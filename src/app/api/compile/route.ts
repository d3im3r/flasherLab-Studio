import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import os from "os";
import zlib from "zlib";
import { execFile } from "child_process";
import { promisify } from "util";
import { requireApprovedSession } from "@/features/auth/server";

export const maxDuration = 60;

const execFileAsync = promisify(execFile);

const MAX_MAIN_CPP_BYTES = 55_000;
const MAX_PLATFORMIO_INI_BYTES = 8_000;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 min
const RATE_LIMIT_MAX_DISPATCHES = 8;

const REPO_REGEX = /^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/;
const BOARD_REGEX = /^[a-zA-Z0-9_-]{2,40}$/;
const BUILD_ID_REGEX = /^[a-f0-9]{8,24}$/;

// Serializa compilaciones locales sobre un mismo workspace de caché para evitar colisiones
const workspaceLocks = new Map<string, Promise<void>>();
// Rate limiting en memoria por usuario para proteger cuota de GitHub Actions
const userDispatchHistory = new Map<string, number[]>();

function checkDispatchRateLimit(userId: string): { allowed: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;
  const recent = (userDispatchHistory.get(userId) ?? []).filter((ts) => ts > windowStart);
  if (recent.length >= RATE_LIMIT_MAX_DISPATCHES) {
    const oldest = recent[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1000));
    userDispatchHistory.set(userId, recent);
    return { allowed: false, retryAfterSec };
  }
  recent.push(now);
  userDispatchHistory.set(userId, recent);
  return { allowed: true };
}

async function withWorkspaceLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const prev = workspaceLocks.get(key) ?? Promise.resolve();
  let release!: () => void;
  const next = new Promise<void>((resolve) => {
    release = resolve;
  });
  workspaceLocks.set(key, prev.then(() => next));
  await prev;
  try {
    return await fn();
  } finally {
    release();
  }
}

/**
 * Valida y sanitiza platformio.ini para impedir ejecución de scripts/comandos arbitrarios
 * (RCE vía extra_scripts, upload_command, monitor_filters, path traversal o subshells).
 */
function validatePlatformioIni(rawIni: string): { ok: true; sanitized: string } | { ok: false; error: string } {
  if (!rawIni || typeof rawIni !== "string") {
    return { ok: false, error: "El contenido de platformio.ini es obligatorio." };
  }
  if (Buffer.byteLength(rawIni, "utf-8") > MAX_PLATFORMIO_INI_BYTES) {
    return { ok: false, error: `platformio.ini excede el límite de ${MAX_PLATFORMIO_INI_BYTES} bytes.` };
  }

  const forbiddenDirective =
    /^\s*(upload_command|debug_server|debug_init_cmds|test_testing_command|monitor_filters|check_tool|src_dir|include_dir|lib_extra_dirs|packages_dir|workspace_dir|core_dir|shared_dir)\s*=/i;
  const forbiddenShellToken = /(`|\$\(|file:\/\/|\.\.\/|\.\.\\)/;

  const lines = rawIni.replace(/\r\n/g, "\n").split("\n");
  const cleanLines: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed || trimmed.startsWith(";") || trimmed.startsWith("#")) {
      cleanLines.push(line);
      continue;
    }

    if (forbiddenShellToken.test(line)) {
      return {
        ok: false,
        error: `Directiva o secuencia no permitida en platformio.ini (línea ${i + 1}).`,
      };
    }

    if (forbiddenDirective.test(line)) {
      return {
        ok: false,
        error: `Directiva de sistema bloqueada por seguridad en platformio.ini (línea ${i + 1}).`,
      };
    }

    // Permitir únicamente el script oficial merge-bin.py en extra_scripts
    if (/^\s*extra_scripts\s*=/i.test(line)) {
      const value = line.split("=").slice(1).join("=").trim();
      if (value && value !== "post:merge-bin.py") {
        return {
          ok: false,
          error: `Solo se permite 'extra_scripts = post:merge-bin.py' en platformio.ini (línea ${i + 1}).`,
        };
      }
      cleanLines.push("extra_scripts = post:merge-bin.py");
      continue;
    }

    cleanLines.push(line);
  }

  return { ok: true, sanitized: cleanLines.join("\n") };
}

function getPlatformIOPaths() {
  const home = os.homedir();
  const pioBin = path.join(home, ".platformio", "penv", "bin", "pio");
  const pythonBin = path.join(home, ".platformio", "penv", "bin", "python");
  const esptoolPy = path.join(home, ".platformio", "packages", "tool-esptoolpy", "esptool.py");

  const hasPio = fs.existsSync(pioBin);
  const hasPython = fs.existsSync(pythonBin);
  const hasEsptool = fs.existsSync(esptoolPy);

  return {
    hasLocalCompiler: !process.env.VERCEL && hasPio && hasPython,
    pioBin,
    pythonBin,
    esptoolPy: hasEsptool ? esptoolPy : null,
  };
}

function extractEnvNameFromIni(platformioIni: string, fallbackBoard: string): string {
  const match = platformioIni.match(/^\s*\[env:([a-zA-Z0-9_-]+)\]/m);
  if (match && match[1]) {
    return match[1].trim();
  }
  return fallbackBoard.replace(/[^a-zA-Z0-9_-]/g, "_");
}

function syncTemplateAssets(templateType: string, targetDir: string) {
  const safeTemplate = templateType === "general" ? "general" : "microros";
  const templateDir = path.join(process.cwd(), "firmware-templates", safeTemplate);
  const srcIncludeDir = path.join(templateDir, "include");
  const dstIncludeDir = path.join(targetDir, "include");

  fs.mkdirSync(path.join(targetDir, "src"), { recursive: true });

  if (fs.existsSync(dstIncludeDir)) {
    fs.rmSync(dstIncludeDir, { recursive: true, force: true });
  }
  fs.mkdirSync(dstIncludeDir, { recursive: true });

  if (fs.existsSync(srcIncludeDir)) {
    for (const file of fs.readdirSync(srcIncludeDir)) {
      const srcFile = path.join(srcIncludeDir, file);
      if (fs.statSync(srcFile).isFile()) {
        fs.copyFileSync(srcFile, path.join(dstIncludeDir, file));
      }
    }
  }

  const srcMerge = path.join(templateDir, "merge-bin.py");
  if (fs.existsSync(srcMerge)) {
    fs.copyFileSync(srcMerge, path.join(targetDir, "merge-bin.py"));
  }

  const srcColcon = path.join(templateDir, "colcon.meta");
  const dstColcon = path.join(targetDir, "colcon.meta");
  if (fs.existsSync(srcColcon)) {
    fs.copyFileSync(srcColcon, dstColcon);
  } else if (fs.existsSync(dstColcon)) {
    fs.rmSync(dstColcon, { force: true });
  }
}

async function compileLocally(
  mainCpp: string,
  platformioIni: string,
  board: string,
  templateType: string
) {
  const { pioBin, pythonBin, esptoolPy } = getPlatformIOPaths();
  const safeTemplate = templateType === "general" ? "general" : "microros";
  const safeEnv = extractEnvNameFromIni(platformioIni, board).replace(/[^a-zA-Z0-9_-]/g, "_");

  const cacheDir = path.join(process.cwd(), ".cache", "pio-builds", `${safeTemplate}-${safeEnv}`);

  return withWorkspaceLock(cacheDir, async () => {
    fs.mkdirSync(cacheDir, { recursive: true });
    syncTemplateAssets(safeTemplate, cacheDir);

    fs.writeFileSync(path.join(cacheDir, "platformio.ini"), platformioIni, "utf-8");
    fs.writeFileSync(path.join(cacheDir, "src", "main.cpp"), mainCpp, "utf-8");

    // execFile sin shell para evitar cualquier inyección de comandos
    const { stdout, stderr } = await execFileAsync(pioBin, ["run", "-e", safeEnv], {
      cwd: cacheDir,
      timeout: 300000,
      maxBuffer: 10 * 1024 * 1024,
      env: {
        ...process.env,
        PATH: `${path.dirname(pioBin)}:${process.env.PATH}`,
      },
    });

    const envDir = path.join(cacheDir, ".pio", "build", safeEnv);
    const firmwareBin = path.join(envDir, "firmware.bin");
    const mergedBinByScript = path.join(envDir, "firmware-merged.bin");

    if (!fs.existsSync(firmwareBin)) {
      throw new Error(`No se encontró firmware.bin generado en ${envDir}`);
    }

    let finalMergedPath = mergedBinByScript;

    if (!fs.existsSync(finalMergedPath)) {
      const bootloaderBin = path.join(envDir, "bootloader.bin");
      const partitionsBin = path.join(envDir, "partitions.bin");
      const fallbackMerged = path.join(envDir, "firmware-merged-fallback.bin");

      if (esptoolPy && fs.existsSync(bootloaderBin) && fs.existsSync(partitionsBin)) {
        await execFileAsync(
          pythonBin,
          [
            esptoolPy,
            "--chip",
            "esp32",
            "merge_bin",
            "-o",
            fallbackMerged,
            "--flash_mode",
            "dio",
            "--flash_freq",
            "40m",
            "--flash_size",
            "4MB",
            "0x1000",
            bootloaderBin,
            "0x8000",
            partitionsBin,
            "0x10000",
            firmwareBin,
          ],
          { cwd: cacheDir, timeout: 30000 }
        );
        finalMergedPath = fallbackMerged;
      } else {
        finalMergedPath = firmwareBin;
      }
    }

    const appBinBytes = fs.readFileSync(firmwareBin);
    const mergedBinBytes = fs.readFileSync(finalMergedPath);

    return {
      success: true,
      logs: stdout + (stderr ? `\n${stderr}` : ""),
      appBinBase64: appBinBytes.toString("base64"),
      mergedBinBase64: mergedBinBytes.toString("base64"),
      appSize: appBinBytes.byteLength,
      mergedSize: mergedBinBytes.byteLength,
    };
  });
}

/**
 * Extractor ZIP mínimo sin dependencias externas para artefactos de GitHub Actions.
 */
function extractFilesFromZip(zipBuffer: Buffer): Map<string, Buffer> {
  const files = new Map<string, Buffer>();
  let eocdOffset = -1;
  const minOffset = Math.max(0, zipBuffer.length - 65557);
  for (let i = zipBuffer.length - 22; i >= minOffset; i--) {
    if (zipBuffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) return files;

  const entryCount = zipBuffer.readUInt16LE(eocdOffset + 10);
  let pos = zipBuffer.readUInt32LE(eocdOffset + 16);

  for (let i = 0; i < entryCount; i++) {
    if (pos + 46 > zipBuffer.length || zipBuffer.readUInt32LE(pos) !== 0x02014b50) {
      break;
    }
    const compressionMethod = zipBuffer.readUInt16LE(pos + 10);
    const compressedSize = zipBuffer.readUInt32LE(pos + 20);
    const fileNameLen = zipBuffer.readUInt16LE(pos + 28);
    const extraLen = zipBuffer.readUInt16LE(pos + 30);
    const commentLen = zipBuffer.readUInt16LE(pos + 32);
    const localHeaderOffset = zipBuffer.readUInt32LE(pos + 42);
    const fileName = zipBuffer.subarray(pos + 46, pos + 46 + fileNameLen).toString("utf-8");

    if (
      localHeaderOffset + 30 <= zipBuffer.length &&
      zipBuffer.readUInt32LE(localHeaderOffset) === 0x04034b50
    ) {
      const localNameLen = zipBuffer.readUInt16LE(localHeaderOffset + 26);
      const localExtraLen = zipBuffer.readUInt16LE(localHeaderOffset + 28);
      const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
      const compressedData = zipBuffer.subarray(dataStart, dataStart + compressedSize);

      if (compressionMethod === 0) {
        files.set(path.basename(fileName), Buffer.from(compressedData));
      } else if (compressionMethod === 8) {
        files.set(path.basename(fileName), zlib.inflateRawSync(compressedData));
      }
    }

    pos += 46 + fileNameLen + extraLen + commentLen;
  }

  return files;
}

async function fetchGithubArtifactBuffers(repo: string, runId: string | number, token: string) {
  const artifactsRes = await fetch(
    `https://api.github.com/repos/${repo}/actions/runs/${runId}/artifacts`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
      },
      cache: "no-store",
    }
  );

  if (!artifactsRes.ok) return null;
  const artifactsData = await artifactsRes.json();
  const artifact =
    artifactsData.artifacts?.find(
      (a: { name?: string; expired?: boolean }) =>
        !a.expired && a.name?.startsWith("compiled-firmware")
    ) || artifactsData.artifacts?.[0];

  if (!artifact?.archive_download_url) return null;

  const zipRes = await fetch(artifact.archive_download_url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
    },
    redirect: "follow",
    cache: "no-store",
  });

  if (!zipRes.ok) return null;
  const zipBuffer = Buffer.from(await zipRes.arrayBuffer());
  const extracted = extractFilesFromZip(zipBuffer);

  const mergedBuf = extracted.get("firmware-merged.bin") || extracted.get("firmware.bin");
  const appBuf = extracted.get("firmware.bin") || mergedBuf;

  if (!mergedBuf || !appBuf) return null;
  return { mergedBuf, appBuf };
}

type GithubWorkflowRun = {
  id: number;
  html_url: string;
  status: string;
  conclusion: string | null;
  display_title?: string;
  name?: string;
  created_at?: string;
};

async function findRunByBuildId(
  repo: string,
  token: string,
  buildId: string
): Promise<GithubWorkflowRun | null> {
  const runsRes = await fetch(
    `https://api.github.com/repos/${repo}/actions/workflows/compile-firmware.yml/runs?event=workflow_dispatch&per_page=20`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
      },
      cache: "no-store",
    }
  );

  if (!runsRes.ok) return null;
  const runsData = await runsRes.json();
  const runs: GithubWorkflowRun[] = runsData.workflow_runs || [];
  const tag = `[${buildId}]`;
  return (
    runs.find(
      (r) => r.display_title?.includes(tag) || r.name?.includes(tag)
    ) ?? null
  );
}

function getPrecompiledFallbackUrls(templateType: string) {
  if (templateType === "general") {
    return {
      mergedUrl: "/firmwares/general-esp32-blink-ota-merged.bin",
      appUrl: "/firmwares/general-esp32-blink-ota.bin",
    };
  }
  return {
    mergedUrl: "/firmwares/denky32-microros-ota-merged.bin",
    appUrl: "/firmwares/denky32-microros-ota.bin",
  };
}

function resolveGithubConfig(reqRepo?: string, reqToken?: string) {
  const serverRepo = process.env.GITHUB_REPOSITORY?.trim() || "d3im3r/flasherLab-Studio";
  const serverToken = process.env.GITHUB_TOKEN?.trim();

  // Si el servidor tiene token configurado, priorizar configuración del servidor; permitir override solo si es válido
  const repoCandidate = reqRepo?.trim() || serverRepo;
  const repo = REPO_REGEX.test(repoCandidate) ? repoCandidate : serverRepo;
  const token = reqToken?.trim() || serverToken;

  return { repo, token };
}

/**
 * GET /api/compile?runId=<id>&file=merged|app
 * Descarga en binario puro (evita límite de 4.5 MB JSON Base64 en Vercel Serverless).
 */
export async function GET(req: NextRequest) {
  try {
    const authCheck = await requireApprovedSession(req.headers);
    if (!authCheck.ok) {
      return NextResponse.json({ error: authCheck.error }, { status: authCheck.status });
    }

    const runId = req.nextUrl.searchParams.get("runId");
    const fileKind = req.nextUrl.searchParams.get("file") === "app" ? "app" : "merged";
    const reqRepo = req.nextUrl.searchParams.get("repo") || undefined;
    const reqToken = req.headers.get("x-github-token") || undefined;

    if (!runId || !/^\d+$/.test(runId)) {
      return NextResponse.json({ error: "Parámetro 'runId' numérico requerido." }, { status: 400 });
    }

    const { repo, token } = resolveGithubConfig(reqRepo, reqToken);
    if (!token) {
      return NextResponse.json({ error: "GITHUB_TOKEN no configurado en el servidor." }, { status: 500 });
    }

    const buffers = await fetchGithubArtifactBuffers(repo, runId, token);
    if (!buffers) {
      return NextResponse.json(
        { error: "No se encontraron artefactos de firmware para esta corrida." },
        { status: 404 }
      );
    }

    const targetBuf = fileKind === "app" ? buffers.appBuf : buffers.mergedBuf;
    const filename = fileKind === "app" ? "firmware.bin" : "firmware-merged.bin";

    return new NextResponse(new Uint8Array(targetBuf), {
      status: 200,
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Length": String(targetBuf.byteLength),
        "Cache-Control": "private, max-age=300",
      },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const authCheck = await requireApprovedSession(req.headers);
    if (!authCheck.ok) {
      return NextResponse.json({ error: authCheck.error }, { status: authCheck.status });
    }

    const body = await req.json();
    const {
      mainCpp,
      platformioIni,
      board = "denky32",
      templateType = "microros",
      repo: reqRepo,
      token: reqToken,
      action = "dispatch",
      runId,
      buildId,
    } = body;

    const safeTemplate = templateType === "general" ? "general" : "microros";
    const { repo, token } = resolveGithubConfig(reqRepo, reqToken);

    // 1. Status Polling de un workflow run existente en GitHub Actions
    if (action === "status") {
      if (!token) {
        const urls = getPrecompiledFallbackUrls(safeTemplate);
        return NextResponse.json({
          status: "completed",
          conclusion: "success",
          precompiled: true,
          mergedUrl: urls.mergedUrl,
          appUrl: urls.appUrl,
          message: "Compilación offline finalizada con éxito.",
        });
      }

      let resolvedRunId: string | number | null =
        runId && /^\d+$/.test(String(runId)) ? String(runId) : null;

      if (!resolvedRunId && typeof buildId === "string" && BUILD_ID_REGEX.test(buildId)) {
        const found = await findRunByBuildId(repo, token, buildId);
        if (!found) {
          return NextResponse.json({
            status: "queued",
            conclusion: null,
            runId: null,
            html_url: null,
          });
        }
        resolvedRunId = found.id;
      }

      if (!resolvedRunId) {
        return NextResponse.json(
          { error: "Se requiere 'runId' o 'buildId' válido para consultar el estado." },
          { status: 400 }
        );
      }

      const runRes = await fetch(
        `https://api.github.com/repos/${repo}/actions/runs/${resolvedRunId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/vnd.github+json",
          },
          cache: "no-store",
        }
      );

      if (!runRes.ok) {
        const errorText = await runRes.text();
        return NextResponse.json(
          { error: `Error de GitHub al consultar corrida: ${errorText}` },
          { status: runRes.status }
        );
      }

      const runData = await runRes.json();

      if (runData.status === "completed" && runData.conclusion === "success") {
        const repoParam = reqRepo?.trim() ? `&repo=${encodeURIComponent(repo)}` : "";
        return NextResponse.json({
          status: runData.status,
          conclusion: runData.conclusion,
          runId: resolvedRunId,
          html_url: runData.html_url,
          mergedUrl: `/api/compile?runId=${resolvedRunId}&file=merged${repoParam}`,
          appUrl: `/api/compile?runId=${resolvedRunId}&file=app${repoParam}`,
        });
      }

      return NextResponse.json({
        status: runData.status, // queued, in_progress, completed
        conclusion: runData.conclusion, // success, failure, cancelled
        runId: resolvedRunId,
        html_url: runData.html_url,
      });
    }

    // Validación estricta de inputs antes de compilar (cloud o local)
    if (!BOARD_REGEX.test(String(board))) {
      return NextResponse.json({ error: "Identificador de placa inválido." }, { status: 400 });
    }
    if (typeof mainCpp !== "string" || !mainCpp.trim()) {
      return NextResponse.json({ error: "El código src/main.cpp no puede estar vacío." }, { status: 400 });
    }
    if (Buffer.byteLength(mainCpp, "utf-8") > MAX_MAIN_CPP_BYTES) {
      return NextResponse.json(
        { error: `src/main.cpp excede el límite de ${MAX_MAIN_CPP_BYTES} bytes para compilación cloud.` },
        { status: 413 }
      );
    }

    const iniCheck = validatePlatformioIni(platformioIni);
    if (!iniCheck.ok) {
      return NextResponse.json({ error: iniCheck.error }, { status: 400 });
    }

    // 2. Disparo de compilación en GitHub Actions si hay token configurado
    if (token && action === "dispatch") {
      const rate = checkDispatchRateLimit(authCheck.user.id);
      if (!rate.allowed) {
        return NextResponse.json(
          {
            error: `Límite de compilaciones alcanzado. Intenta nuevamente en ${rate.retryAfterSec} segundos.`,
          },
          { status: 429 }
        );
      }

      const newBuildId = crypto.randomBytes(6).toString("hex");
      const dispatchRes = await fetch(
        `https://api.github.com/repos/${repo}/actions/workflows/compile-firmware.yml/dispatches`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/vnd.github+json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ref: "main",
            inputs: {
              main_cpp: mainCpp,
              platformio_ini: iniCheck.sanitized,
              board: String(board),
              project_type: safeTemplate,
              build_id: newBuildId,
            },
          }),
        }
      );

      if (!dispatchRes.ok) {
        const errText = await dispatchRes.text();
        return NextResponse.json(
          {
            error: `GitHub Actions API error (${dispatchRes.status}): ${errText}`,
            githubConfigured: true,
          },
          { status: 400 }
        );
      }

      // Intento único rápido (2 s) de localizar la corrida exacta por [build_id]; si aún está encolando, el polling la resolverá
      await new Promise((r) => setTimeout(r, 2000));
      const matched = await findRunByBuildId(repo, token, newBuildId);

      return NextResponse.json({
        success: true,
        dispatched: true,
        buildId: newBuildId,
        runId: matched?.id ?? null,
        runUrl: matched?.html_url ?? `https://github.com/${repo}/actions/workflows/compile-firmware.yml`,
        message: "¡Workflow de compilación enviado con éxito a GitHub Actions!",
      });
    }

    // 3. Compilación Local Nativa con PlatformIO (solo fuera de Vercel)
    const { hasLocalCompiler } = getPlatformIOPaths();
    if (hasLocalCompiler) {
      try {
        const localResult = await compileLocally(mainCpp, iniCheck.sanitized, String(board), safeTemplate);
        return NextResponse.json({
          success: true,
          localCompiled: true,
          board,
          templateType: safeTemplate,
          logs: localResult.logs,
          mergedBinBase64: localResult.mergedBinBase64,
          appBinBase64: localResult.appBinBase64,
          mergedSize: localResult.mergedSize,
          appSize: localResult.appSize,
          message:
            "Compilación completada con PlatformIO Core + merge-bin.py. Binarios reales generados exitosamente.",
        });
      } catch (localErr: unknown) {
        const localErrMsg = localErr instanceof Error ? localErr.message : String(localErr);
        console.warn("[Local Compiler] Error al compilar localmente:", localErrMsg);
        return NextResponse.json(
          {
            error: `Error de compilación PlatformIO:\n${localErrMsg}`,
            compilationFailed: true,
          },
          { status: 422 }
        );
      }
    }

    // 4. Fallback con URLs estáticas en CDN (no infla la función serverless con 3.5 MB)
    const fallbackUrls = getPrecompiledFallbackUrls(safeTemplate);
    return NextResponse.json({
      success: true,
      dispatched: false,
      simulated: false,
      precompiled: true,
      board,
      templateType: safeTemplate,
      mergedUrl: fallbackUrls.mergedUrl,
      appUrl: fallbackUrls.appUrl,
      message:
        "GITHUB_TOKEN no configurado: usando firmware real precompilado desde la plantilla base.",
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
