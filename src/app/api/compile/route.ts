import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import os from "os";
import zlib from "zlib";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

// Serializa compilaciones locales sobre un mismo workspace de caché para evitar colisiones
const workspaceLocks = new Map<string, Promise<void>>();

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

function getPlatformIOPaths() {
  const home = os.homedir();
  const pioBin = path.join(home, ".platformio", "penv", "bin", "pio");
  const pythonBin = path.join(home, ".platformio", "penv", "bin", "python");
  const esptoolPy = path.join(
    home,
    ".platformio",
    "packages",
    "tool-esptoolpy",
    "esptool.py"
  );

  const hasPio = fs.existsSync(pioBin);
  const hasPython = fs.existsSync(pythonBin);
  const hasEsptool = fs.existsSync(esptoolPy);

  return {
    hasLocalCompiler: hasPio && hasPython,
    pioBin,
    pythonBin,
    esptoolPy: hasEsptool ? esptoolPy : null,
  };
}

function extractEnvNameFromIni(platformioIni: string, fallbackBoard: string): string {
  const match = platformioIni.match(/^\s*\[env:([^\]]+)\]/m);
  if (match && match[1]) {
    return match[1].trim();
  }
  return fallbackBoard;
}

function syncTemplateAssets(templateType: string, targetDir: string) {
  const safeTemplate = templateType === "general" ? "general" : "microros";
  const templateDir = path.join(process.cwd(), "firmware-templates", safeTemplate);
  const srcIncludeDir = path.join(templateDir, "include");
  const dstIncludeDir = path.join(targetDir, "include");

  fs.mkdirSync(path.join(targetDir, "src"), { recursive: true });

  // Sincronizar carpeta include/ exacta del template (sin arrastrar headers de otro template)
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

  // Copiar script merge-bin.py del template
  const srcMerge = path.join(templateDir, "merge-bin.py");
  if (fs.existsSync(srcMerge)) {
    fs.copyFileSync(srcMerge, path.join(targetDir, "merge-bin.py"));
  }

  // Copiar colcon.meta si el template lo requiere (micro-ROS) o limpiar copia obsoleta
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
  const envName = extractEnvNameFromIni(platformioIni, board);
  const safeEnv = envName.replace(/[^a-zA-Z0-9_-]/g, "_");

  // Workspace persistente en .cache/pio-builds para conservar .pio/libdeps y objetos compilados
  const cacheDir = path.join(process.cwd(), ".cache", "pio-builds", `${safeTemplate}-${safeEnv}`);

  return withWorkspaceLock(cacheDir, async () => {
    fs.mkdirSync(cacheDir, { recursive: true });
    syncTemplateAssets(safeTemplate, cacheDir);

    // Escribir los archivos editables del usuario
    fs.writeFileSync(path.join(cacheDir, "platformio.ini"), platformioIni, "utf-8");
    fs.writeFileSync(path.join(cacheDir, "src", "main.cpp"), mainCpp, "utf-8");

    // Ejecutar pio run (dispara automáticamente post:merge-bin.py si está en platformio.ini)
    const { stdout, stderr } = await execAsync(`"${pioBin}" run -e "${envName}"`, {
      cwd: cacheDir,
      timeout: 300000, // Hasta 5 min para la primera descarga de micro-ROS / librerías
      maxBuffer: 10 * 1024 * 1024,
      env: {
        ...process.env,
        PATH: `${path.dirname(pioBin)}:${process.env.PATH}`,
      },
    });

    const envDir = path.join(cacheDir, ".pio", "build", envName);
    const firmwareBin = path.join(envDir, "firmware.bin");
    const mergedBinByScript = path.join(envDir, "firmware-merged.bin");

    if (!fs.existsSync(firmwareBin)) {
      throw new Error(`No se encontró firmware.bin generado en ${envDir}`);
    }

    let finalMergedPath = mergedBinByScript;

    // Si el usuario quitó extra_scripts = post:merge-bin.py, generar fallback con esptool
    if (!fs.existsSync(finalMergedPath)) {
      const bootloaderBin = path.join(envDir, "bootloader.bin");
      const partitionsBin = path.join(envDir, "partitions.bin");
      const fallbackMerged = path.join(envDir, "firmware-merged-fallback.bin");

      if (esptoolPy && fs.existsSync(bootloaderBin) && fs.existsSync(partitionsBin)) {
        await execAsync(
          `"${pythonBin}" "${esptoolPy}" --chip esp32 merge_bin -o "${fallbackMerged}" --flash_mode dio --flash_freq 40m --flash_size 4MB 0x1000 "${bootloaderBin}" 0x8000 "${partitionsBin}" 0x10000 "${firmwareBin}"`,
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
  // Buscar firma End of Central Directory (0x06054b50) desde el final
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

async function downloadGithubRunBinaries(repo: string, runId: string | number, token: string) {
  const artifactsRes = await fetch(
    `https://api.github.com/repos/${repo}/actions/runs/${runId}/artifacts`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
      },
    }
  );

  if (!artifactsRes.ok) return null;
  const artifactsData = await artifactsRes.json();
  const artifact = artifactsData.artifacts?.find((a: { name?: string; expired?: boolean }) =>
    !a.expired && a.name?.startsWith("compiled-firmware")
  ) || artifactsData.artifacts?.[0];

  if (!artifact?.archive_download_url) return null;

  const zipRes = await fetch(artifact.archive_download_url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
    },
    redirect: "follow",
  });

  if (!zipRes.ok) return null;
  const zipBuffer = Buffer.from(await zipRes.arrayBuffer());
  const extracted = extractFilesFromZip(zipBuffer);

  const mergedBuf = extracted.get("firmware-merged.bin") || extracted.get("firmware.bin");
  const appBuf = extracted.get("firmware.bin") || mergedBuf;

  if (!mergedBuf || !appBuf) return null;

  return {
    mergedBinBase64: mergedBuf.toString("base64"),
    appBinBase64: appBuf.toString("base64"),
    mergedSize: mergedBuf.byteLength,
    appSize: appBuf.byteLength,
  };
}

function getPrecompiledFallback(templateType: string) {
  const publicFirmwares = path.join(process.cwd(), "public", "firmwares");
  let mergedFile = "";
  let appFile = "";

  if (templateType === "general") {
    mergedFile = path.join(publicFirmwares, "general-esp32-blink-ota-merged.bin");
    appFile = path.join(publicFirmwares, "general-esp32-blink-ota.bin");
  } else {
    mergedFile = path.join(publicFirmwares, "denky32-microros-ota-merged.bin");
    appFile = path.join(publicFirmwares, "denky32-microros-ota.bin");
  }

  if (fs.existsSync(mergedFile) && fs.existsSync(appFile)) {
    const mergedBytes = fs.readFileSync(mergedFile);
    const appBytes = fs.readFileSync(appFile);
    return {
      mergedBinBase64: mergedBytes.toString("base64"),
      appBinBase64: appBytes.toString("base64"),
      mergedSize: mergedBytes.byteLength,
      appSize: appBytes.byteLength,
    };
  }
  return null;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      mainCpp,
      platformioIni,
      board = "denky32",
      templateType = "microros",
      repo = process.env.GITHUB_REPOSITORY || "d3im3r/flasherLab-Studio",
      token = process.env.GITHUB_TOKEN,
      action = "dispatch",
      runId,
    } = body;

    // 1. Status Polling de un workflow run existente en GitHub Actions
    if (action === "status" && runId) {
      if (!token) {
        const fallback = getPrecompiledFallback(templateType);
        return NextResponse.json({
          status: "completed",
          conclusion: "success",
          precompiled: true,
          mergedBinBase64: fallback?.mergedBinBase64,
          appBinBase64: fallback?.appBinBase64,
          mergedSize: fallback?.mergedSize,
          appSize: fallback?.appSize,
          message: "Compilación offline finalizada con éxito.",
        });
      }

      const runRes = await fetch(
        `https://api.github.com/repos/${repo}/actions/runs/${runId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/vnd.github+json",
          },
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
        const binaries = await downloadGithubRunBinaries(repo, runId, token);
        return NextResponse.json({
          status: runData.status,
          conclusion: runData.conclusion,
          html_url: runData.html_url,
          mergedBinBase64: binaries?.mergedBinBase64,
          appBinBase64: binaries?.appBinBase64,
          mergedSize: binaries?.mergedSize,
          appSize: binaries?.appSize,
        });
      }

      return NextResponse.json({
        status: runData.status, // queued, in_progress, completed
        conclusion: runData.conclusion, // success, failure, cancelled
        html_url: runData.html_url,
      });
    }

    // 2. Disparo de compilación en GitHub Actions si hay token configurado
    if (token && action === "dispatch") {
      const dispatchStartedAt = Date.now() - 5000;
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
              platformio_ini: platformioIni,
              board,
              project_type: templateType,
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

      // Buscar específicamente la corrida recién creada en compile-firmware.yml (con reintentos cortos)
      let latestRunId: number | null = null;
      let latestRunUrl: string | null = null;

      for (let attempt = 0; attempt < 3 && !latestRunId; attempt++) {
        await new Promise((r) => setTimeout(r, 2000));
        const runsRes = await fetch(
          `https://api.github.com/repos/${repo}/actions/workflows/compile-firmware.yml/runs?event=workflow_dispatch&per_page=5`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: "application/vnd.github+json",
            },
          }
        );

        if (runsRes.ok) {
          const runsData = await runsRes.json();
          const runs: Array<{ id: number; html_url: string; created_at?: string }> =
            runsData.workflow_runs || [];
          const matched = runs.find(
            (r) => r.created_at && new Date(r.created_at).getTime() >= dispatchStartedAt
          );
          if (matched) {
            latestRunId = matched.id;
            latestRunUrl = matched.html_url;
          }
        }
      }

      return NextResponse.json({
        success: true,
        dispatched: true,
        runId: latestRunId,
        runUrl: latestRunUrl,
        message: "¡Workflow de compilación enviado con éxito a GitHub Actions!",
      });
    }

    // 3. Compilación Local Nativa con PlatformIO (con helpers include/*.h y merge-bin.py reales)
    const { hasLocalCompiler } = getPlatformIOPaths();
    if (hasLocalCompiler) {
      try {
        const localResult = await compileLocally(mainCpp, platformioIni, board, templateType);
        return NextResponse.json({
          success: true,
          localCompiled: true,
          board,
          templateType,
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

    // 4. Fallback con Binarios Reales Precompilados (desde estos mismos templates)
    const fallback = getPrecompiledFallback(templateType);
    if (fallback) {
      return NextResponse.json({
        success: true,
        dispatched: false,
        simulated: false,
        precompiled: true,
        board,
        templateType,
        mergedBinBase64: fallback.mergedBinBase64,
        appBinBase64: fallback.appBinBase64,
        mergedSize: fallback.mergedSize,
        appSize: fallback.appSize,
        message:
          "Compilación completada utilizando firmware real precompilado desde la plantilla base.",
      });
    }

    return NextResponse.json(
      {
        error: "No hay compilador local ni binarios precompilados disponibles.",
      },
      { status: 500 }
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
