"use client";

import { useState, useEffect, useRef } from "react";
import {
  Cloud,
  FileCode,
  Settings,
  Bot,
  Zap,
  Check,
  Copy,
  RotateCcw,
  Download,
  Terminal,
  ExternalLink,
  Flame,
  Wifi,
  CheckCircle2,
  KeyRound,
  Cpu,
} from "lucide-react";
import type { FlashFileEntry } from "@/features/flasher/types";
import {
  TEMPLATE_MICROROS,
  TEMPLATE_GENERAL,
  COMPILER_BOARDS,
} from "../templates";
import { useLanguage } from "@/features/language";
import { formatBytes } from "@/shared/lib/utils";

interface CloudCompileCardProps {
  onLoadBinaryToFlasher: (file: FlashFileEntry) => void;
  onLoadBinaryToOta?: (file: File) => void;
  onLog: (msg: string, type?: "stdout" | "system" | "error") => void;
}

function decodeBase64ToBytes(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export function CloudCompileCard({
  onLoadBinaryToFlasher,
  onLoadBinaryToOta,
  onLog,
}: CloudCompileCardProps) {
  const { translate } = useLanguage();

  // Template seleccionado: microros o general
  const [selectedTemplateId, setSelectedTemplateId] = useState<"microros" | "general">("microros");
  const [activeFileTab, setActiveFileTab] = useState<"cpp" | "ini">("cpp");

  // Archivos editables en memoria
  const [mainCpp, setMainCpp] = useState<string>(TEMPLATE_MICROROS.mainCpp);
  const [platformioIni, setPlatformioIni] = useState<string>(TEMPLATE_MICROROS.platformioIni);

  // Placa seleccionada
  const [selectedBoard, setSelectedBoard] = useState<string>("denky32");

  // Configuración de GitHub (lazy init en cliente, oculto inicialmente por showGithubSettings=false)
  const [githubRepo, setGithubRepo] = useState<string>(() => {
    if (typeof window === "undefined") return "d3im3r/flasherLab-Studio";
    return localStorage.getItem("flasherlab_gh_repo") || "d3im3r/flasherLab-Studio";
  });
  const [githubToken, setGithubToken] = useState<string>(() => {
    if (typeof window === "undefined") return "";
    return localStorage.getItem("flasherlab_gh_token") || "";
  });
  const [showGithubSettings, setShowGithubSettings] = useState<boolean>(false);

  // Estado del proceso de compilación
  const [compileStatus, setCompileStatus] = useState<
    "idle" | "dispatching" | "compiling" | "success" | "error"
  >("idle");
  const [compileLogs, setCompileLogs] = useState<string[]>([]);
  const [activeRunUrl, setActiveRunUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [compiledBinaries, setCompiledBinaries] = useState<{
    merged: FlashFileEntry | null;
    otaFile: File | null;
  }>({ merged: null, otaFile: null });

  const terminalEndRef = useRef<HTMLDivElement>(null);
  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pollCancelledRef = useRef<boolean>(false);

  const stopPolling = () => {
    pollCancelledRef.current = true;
    if (pollTimerRef.current) {
      clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopPolling();
  }, []);

  // Autoscroll del log de compilación
  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [compileLogs]);

  // Cambiar template
  const handleSelectTemplate = (templateId: "microros" | "general") => {
    stopPolling();
    setSelectedTemplateId(templateId);
    const tmpl = templateId === "microros" ? TEMPLATE_MICROROS : TEMPLATE_GENERAL;
    setMainCpp(tmpl.mainCpp);
    setPlatformioIni(tmpl.platformioIni);
    setSelectedBoard(tmpl.defaultBoard);
    setCompileStatus("idle");
    setCompiledBinaries({ merged: null, otaFile: null });
    onLog(`[Compilador Online] Template cambiado a: ${tmpl.name}`, "system");
  };

  // Cambiar placa objetivo y sincronizar con platformio.ini
  const handleBoardChange = (boardId: string) => {
    setSelectedBoard(boardId);
    setPlatformioIni((prev) => {
      // Reemplaza [env:...] y la línea exacta board = ... sin alterar board_build.* ni board_microros_*
      return prev
        .replace(/^(\s*\[env:)[^\]]+(\])/m, `$1${boardId}$2`)
        .replace(/^(\s*board\s*=\s*).+$/m, `$1${boardId}`);
    });
    onLog(`[Compilador Online] Placa actualizada a: ${boardId} en platformio.ini`, "system");
  };

  // Reset al template por defecto
  const handleResetToTemplate = () => {
    const tmpl = selectedTemplateId === "microros" ? TEMPLATE_MICROROS : TEMPLATE_GENERAL;
    setMainCpp(tmpl.mainCpp);
    setPlatformioIni(tmpl.platformioIni);
    setSelectedBoard(tmpl.defaultBoard);
    onLog(`[Compilador Online] Archivos restaurados a los valores iniciales del template.`, "system");
  };

  // Copiar código actual al portapapeles
  const handleCopyCurrentFile = async () => {
    const content = activeFileTab === "cpp" ? mainCpp : platformioIni;
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Guardar configuración de GitHub
  const handleSaveGithubSettings = () => {
    if (typeof window !== "undefined") {
      localStorage.setItem("flasherlab_gh_token", githubToken.trim());
      localStorage.setItem("flasherlab_gh_repo", githubRepo.trim());
    }
    setShowGithubSettings(false);
    onLog("[Compilador Online] Configuración de GitHub actualizada.", "system");
  };

  // Interceptar tecla Tab en el textarea para insertar 2 espacios
  const handleKeyDownTab = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const value = target.value;
      const newValue = value.substring(0, start) + "  " + value.substring(end);

      if (activeFileTab === "cpp") {
        setMainCpp(newValue);
      } else {
        setPlatformioIni(newValue);
      }

      setTimeout(() => {
        target.selectionStart = target.selectionEnd = start + 2;
      }, 0);
    }
  };

  // Helper para cargar binarios reales a partir de Uint8Array (streaming o base64)
  const applyCompiledBinaryBytes = (
    mergedBytes: Uint8Array,
    appBytes: Uint8Array,
    logs?: string,
    message?: string,
    targetBoard = selectedBoard,
    targetTemplate = selectedTemplateId
  ) => {
    const mergedEntry: FlashFileEntry = {
      id: `cloud-${targetBoard}-${Date.now()}`,
      name: `${targetTemplate}-${targetBoard}-merged.bin`,
      size: mergedBytes.byteLength,
      data: mergedBytes,
      address: 0x0000,
    };

    const otaBlob = new Blob([appBytes.buffer as ArrayBuffer], {
      type: "application/octet-stream",
    });
    const otaFileObj = new File(
      [otaBlob],
      `${targetTemplate}-${targetBoard}-firmware.bin`,
      { type: "application/octet-stream" }
    );

    setCompiledBinaries({
      merged: mergedEntry,
      otaFile: otaFileObj,
    });

    if (logs) {
      const lines = logs
        .split("\n")
        .filter((l: string) => l.trim().length > 0)
        .slice(-35);
      setCompileLogs(lines);
    } else {
      setCompileLogs((prev) => [
        ...prev,
        `[Compilador] ✅ ${message || "Compilación exitosa."}`,
        `[Salida] Firmware Merged: ${(mergedBytes.byteLength / 1024).toFixed(1)} KB (Offset 0x0000 con Bootloader + Particiones + boot_app0 + App)`,
        `[Salida] Firmware App OTA: ${(appBytes.byteLength / 1024).toFixed(1)} KB (Offset 0x10000)`,
      ]);
    }

    setCompileStatus("success");
    onLog(
      `[Compilador Online] 🎉 Compilación exitosa para ${targetBoard}. Binario real (${(mergedBytes.byteLength / 1024).toFixed(1)} KB) listo para flashear.`,
      "system"
    );
  };

  const applyCompiledBinaries = (
    mergedBase64: string,
    appBase64: string,
    logs?: string,
    message?: string,
    targetBoard = selectedBoard,
    targetTemplate = selectedTemplateId
  ) => {
    applyCompiledBinaryBytes(
      decodeBase64ToBytes(mergedBase64),
      decodeBase64ToBytes(appBase64),
      logs,
      message,
      targetBoard,
      targetTemplate
    );
  };

  const downloadCompiledBinariesFromUrls = async (
    mergedUrl: string,
    appUrl: string,
    tokenHeader?: string,
    message?: string,
    targetBoard = selectedBoard,
    targetTemplate = selectedTemplateId
  ) => {
    const headers: Record<string, string> = {};
    if (tokenHeader && mergedUrl.startsWith("/api/")) {
      headers["x-github-token"] = tokenHeader;
    }

    const [mergedRes, appRes] = await Promise.all([
      fetch(mergedUrl, { headers }),
      fetch(appUrl, { headers }),
    ]);

    if (!mergedRes.ok || !appRes.ok) {
      throw new Error("No se pudieron descargar los binarios compilados desde el servidor.");
    }

    const [mergedBuf, appBuf] = await Promise.all([
      mergedRes.arrayBuffer(),
      appRes.arrayBuffer(),
    ]);

    applyCompiledBinaryBytes(
      new Uint8Array(mergedBuf),
      new Uint8Array(appBuf),
      undefined,
      message,
      targetBoard,
      targetTemplate
    );
  };

  // Compilar con GitHub Actions o PlatformIO local nativo
  const handleStartCompile = async () => {
    stopPolling();
    pollCancelledRef.current = false;
    setCompileStatus("dispatching");
    setCompileLogs([
      `[PlatformIO Cloud Builder] Iniciando proceso de compilación...`,
      `[Configuración] Template: ${selectedTemplateId.toUpperCase()} · Placa: ${selectedBoard}`,
      `[Empaquetado] Preparando src/main.cpp (${mainCpp.length} bytes) y platformio.ini (${platformioIni.length} bytes)...`,
    ]);
    setActiveRunUrl(null);
    setCompiledBinaries({ merged: null, otaFile: null });

    try {
      const response = await fetch("/api/compile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mainCpp,
          platformioIni,
          board: selectedBoard,
          templateType: selectedTemplateId,
          repo: githubRepo.trim() || undefined,
          token: githubToken.trim() || undefined,
          action: "dispatch",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Fallo en la llamada al servicio de compilación");
      }

      if (data.mergedBinBase64 && data.appBinBase64) {
        applyCompiledBinaries(data.mergedBinBase64, data.appBinBase64, data.logs, data.message);
      } else if (data.mergedUrl && data.appUrl) {
        await downloadCompiledBinariesFromUrls(
          data.mergedUrl,
          data.appUrl,
          githubToken.trim() || undefined,
          data.message
        );
      } else if (data.dispatched && (data.runId || data.buildId)) {
        if (data.runUrl) setActiveRunUrl(data.runUrl);
        setCompileLogs((prev) => [
          ...prev,
          `[GitHub Actions] ✅ Workflow disparado exitosamente (ID: ${data.buildId || data.runId}).`,
          ...(data.runUrl ? [`[GitHub Actions] URL de Ejecución: ${data.runUrl}`] : []),
          `[GitHub Actions] Esperando compilación y descarga automática de binarios...`,
        ]);
        setCompileStatus("compiling");

        let currentRunId: string | number | null = data.runId ?? null;
        const activeBuildId: string | undefined = data.buildId;
        const activeRepo = githubRepo.trim() || undefined;
        const activeToken = githubToken.trim() || undefined;
        const activeTemplate = selectedTemplateId;
        const activeBoard = selectedBoard;
        const startedAt = Date.now();
        const MAX_POLL_DURATION_MS = 12 * 60 * 1000; // 12 minutos máximo
        let attempt = 0;

        const scheduleNextPoll = () => {
          if (pollCancelledRef.current) return;
          // Backoff progresivo: 8s -> 10s -> 12s -> 15s (reduce 3x la carga sobre GitHub API)
          const delayMs = attempt < 2 ? 8000 : attempt < 5 ? 12000 : 15000;
          attempt += 1;

          pollTimerRef.current = setTimeout(async () => {
            if (pollCancelledRef.current) return;

            if (Date.now() - startedAt > MAX_POLL_DURATION_MS) {
              stopPolling();
              const timeoutMsg = "Tiempo de espera excedido (12 min). Revisa el estado en GitHub Actions.";
              setCompileStatus("error");
              setCompileLogs((prev) => [...prev, `[GitHub Actions] ❌ ${timeoutMsg}`]);
              onLog(`[Compilador Error] ${timeoutMsg}`, "error");
              return;
            }

            try {
              const statusRes = await fetch("/api/compile", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  action: "status",
                  runId: currentRunId,
                  buildId: activeBuildId,
                  repo: activeRepo,
                  token: activeToken,
                  templateType: activeTemplate,
                }),
              });
              const statusData = await statusRes.json();
              if (!statusRes.ok) {
                scheduleNextPoll();
                return;
              }

              if (statusData.runId && !currentRunId) {
                currentRunId = statusData.runId;
              }
              if (statusData.html_url) {
                setActiveRunUrl(statusData.html_url);
              }

              if (statusData.status === "completed") {
                stopPolling();
                if (statusData.conclusion === "success" && statusData.mergedUrl && statusData.appUrl) {
                  setCompileLogs((prev) => [
                    ...prev,
                    `[GitHub Actions] 📦 Compilación completada. Descargando binarios reales...`,
                  ]);
                  await downloadCompiledBinariesFromUrls(
                    statusData.mergedUrl,
                    statusData.appUrl,
                    activeToken,
                    "Artefactos reales descargados desde GitHub Actions.",
                    activeBoard,
                    activeTemplate
                  );
                } else if (
                  statusData.conclusion === "success" &&
                  statusData.mergedBinBase64 &&
                  statusData.appBinBase64
                ) {
                  applyCompiledBinaries(
                    statusData.mergedBinBase64,
                    statusData.appBinBase64,
                    undefined,
                    "Artefactos reales descargados desde GitHub Actions.",
                    activeBoard,
                    activeTemplate
                  );
                } else {
                  const errMsg = `GitHub Actions finalizó con estado: ${statusData.conclusion || "error"}`;
                  setCompileStatus("error");
                  setCompileLogs((prev) => [...prev, `[GitHub Actions] ❌ ${errMsg}`]);
                  onLog(`[Compilador Error] ${errMsg}`, "error");
                }
                return;
              }
            } catch {
              // Ignorar fallos transitorios de red en polling y continuar
            }

            scheduleNextPoll();
          }, delayMs);
        };

        scheduleNextPoll();
      } else {
        throw new Error("El compilador no devolvió binarios válidos.");
      }
    } catch (err: unknown) {
      stopPolling();
      const errMsg = err instanceof Error ? err.message : String(err);
      setCompileStatus("error");
      setCompileLogs((prev) => [
        ...prev,
        `[Compilador Error] ❌ ${errMsg}`,
        `[Sugerencia] Revisa la sintaxis de main.cpp o las dependencias en platformio.ini.`,
      ]);
      onLog(`[Compilador Error] ${errMsg}`, "error");
    }
  };

  // Enviar binario al Flasheador USB
  const handleSendToFlasher = () => {
    if (compiledBinaries.merged) {
      onLoadBinaryToFlasher(compiledBinaries.merged);
      onLog(
        `[Compilador Online] 🔥 '${compiledBinaries.merged.name}' cargado en el Flasheador USB a 0x0000.`,
        "system"
      );
    }
  };

  // Enviar binario al Actualizador OTA
  const handleSendToOta = () => {
    if (compiledBinaries.otaFile && onLoadBinaryToOta) {
      onLoadBinaryToOta(compiledBinaries.otaFile);
      onLog(
        `[Compilador Online] 📡 '${compiledBinaries.otaFile.name}' cargado en Actualizaciones OTA.`,
        "system"
      );
    }
  };

  // Descargar archivo binario localmente (Merged 0x0000 o App puro para OTA)
  const handleDownloadBinary = (isMerged: boolean) => {
    let blob: Blob | null = null;
    let filename = "";

    if (isMerged) {
      if (!compiledBinaries.merged) return;
      blob = new Blob([compiledBinaries.merged.data.buffer as ArrayBuffer], {
        type: "application/octet-stream",
      });
      filename = `${selectedTemplateId}-${selectedBoard}-merged.bin`;
    } else {
      if (!compiledBinaries.otaFile) return;
      blob = compiledBinaries.otaFile;
      filename = `${selectedTemplateId}-${selectedBoard}-firmware.bin`;
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-2xl border border-app-grid bg-app-panel p-4 sm:p-6 lg:p-7 shadow-xl backdrop-blur flex flex-col space-y-6 w-full animate-fadeIn">
      {/* Barra Superior con Título y Estado */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-app-grid/60">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-app-orange/15 border border-app-orange/30 flex items-center justify-center text-app-orange shrink-0 shadow-sm">
            <Cloud className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm sm:text-base font-bold text-app-text">
                {translate("5. Online Cloud Compiler")}
              </span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-app-orange/15 text-app-orange border border-app-orange/30 font-semibold">
                GitHub Actions + PlatformIO
              </span>
            </div>
            <p className="text-xs text-app-muted">
              {translate(
                "Build ESP32 firmwares online from source code without installing Python or PlatformIO locally."
              )}
            </p>
          </div>
        </div>

        {/* Acciones de Cabecera: Configuración GitHub */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowGithubSettings(!showGithubSettings)}
            className={`px-3 py-1.5 rounded-xl border text-xs font-mono flex items-center gap-1.5 transition cursor-pointer ${
              showGithubSettings
                ? "bg-app-cyan/15 border-app-cyan text-app-cyan"
                : "border-app-grid bg-app-bg/80 text-app-muted hover:text-app-text"
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>{translate("GitHub Actions Config")}</span>
          </button>
        </div>
      </div>

      {/* Panel Desplegable de Configuración de GitHub */}
      {showGithubSettings && (
        <div className="p-4 rounded-xl border border-app-grid bg-app-bg space-y-3 font-mono text-xs animate-fadeIn">
          <div className="flex items-center justify-between">
            <span className="font-bold text-app-text flex items-center gap-1.5">
              <KeyRound className="w-4 h-4 text-app-cyan" />
              {translate("GitHub Repository & Token Settings")}
            </span>
            <span className="text-[11px] text-app-muted">
              {translate("Optional · Uses default runners if blank")}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="space-y-1">
              <label className="text-[11px] text-app-muted block">
                {translate("GitHub Repository (owner/repo):")}
              </label>
              <input
                type="text"
                value={githubRepo}
                onChange={(e) => setGithubRepo(e.target.value)}
                placeholder="d3im3r/flasherLab-Studio"
                className="w-full px-3 py-2 rounded-lg bg-app-panel border border-app-grid text-app-text focus:outline-none focus:border-app-cyan"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] text-app-muted block">
                {translate("Personal Access Token (PAT):")}
              </label>
              <input
                type="password"
                value={githubToken}
                onChange={(e) => setGithubToken(e.target.value)}
                placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                className="w-full px-3 py-2 rounded-lg bg-app-panel border border-app-grid text-app-text focus:outline-none focus:border-app-cyan"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-app-grid/50">
            <p className="text-[11px] text-app-muted font-sans">
              {translate("Requires permissions: 'repo' and 'actions:write' to trigger workflows.")}
            </p>
            <button
              type="button"
              onClick={handleSaveGithubSettings}
              className="px-3.5 py-1.5 rounded-lg bg-app-cyan text-slate-950 font-bold hover:bg-app-cyan/90 transition cursor-pointer"
            >
              {translate("Save Settings")}
            </button>
          </div>
        </div>
      )}

      {/* Selector de Templates: micro-ROS vs General ESP32 */}
      <div className="space-y-2">
        <label className="text-xs font-mono uppercase tracking-wider text-app-muted font-bold block">
          {translate("Select Project Architecture & Template:")}
        </label>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Opción 1: micro-ROS & OTA */}
          <button
            type="button"
            onClick={() => handleSelectTemplate("microros")}
            className={`p-3.5 sm:p-4 rounded-xl border text-left transition flex items-start gap-3.5 cursor-pointer ${
              selectedTemplateId === "microros"
                ? "bg-app-cyan/10 border-app-cyan shadow-md"
                : "bg-app-bg border-app-grid hover:border-app-cyan/50 hover:bg-app-panel"
            }`}
          >
            <div
              className={`p-2.5 rounded-lg shrink-0 ${
                selectedTemplateId === "microros"
                  ? "bg-app-cyan/20 text-app-cyan"
                  : "bg-app-panel text-app-muted"
              }`}
            >
              <Bot className="w-5 h-5" />
            </div>
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-xs sm:text-sm text-app-text">
                  micro-ROS & OTA (ROS 2 Humble)
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-app-cyan/15 text-app-cyan border border-app-cyan/30">
                  ROS 2 + Wi-Fi
                </span>
              </div>
              <p className="text-[11px] text-app-muted leading-relaxed font-sans">
                {translate(
                  "ROS 2 Humble node (/counter, /chip_temperature, /led) with ESP32_ROS_AP captive portal (192.168.4.1), NVS, OLED/Serial and Web OTA /update."
                )}
              </p>
            </div>
          </button>

          {/* Opción 2: General ESP32 & OTA (Sin micro-ROS) */}
          <button
            type="button"
            onClick={() => handleSelectTemplate("general")}
            className={`p-3.5 sm:p-4 rounded-xl border text-left transition flex items-start gap-3.5 cursor-pointer ${
              selectedTemplateId === "general"
                ? "bg-app-orange/10 border-app-orange shadow-md"
                : "bg-app-bg border-app-grid hover:border-app-orange/50 hover:bg-app-panel"
            }`}
          >
            <div
              className={`p-2.5 rounded-lg shrink-0 ${
                selectedTemplateId === "general"
                  ? "bg-app-orange/20 text-app-orange"
                  : "bg-app-panel text-app-muted"
              }`}
            >
              <Zap className="w-5 h-5" />
            </div>
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-xs sm:text-sm text-app-text">
                  General ESP32 & OTA (Blink + Portal)
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-app-orange/15 text-app-orange border border-app-orange/30">
                  Wi-Fi OTA · Sin micro-ROS
                </span>
              </div>
              <p className="text-[11px] text-app-muted leading-relaxed font-sans">
                {translate(
                  "Standalone Arduino ESP32 template with ESP32_CONFIG_AP captive portal (192.168.4.1), NVS, OLED/Serial, Web OTA /update and non-blocking Blink."
                )}
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* Selector de Placa Objetivo */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border border-app-grid bg-app-bg font-mono text-xs">
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-app-cyan shrink-0" />
          <span className="text-app-muted">{translate("Target Microcontroller / Board:")}</span>
        </div>

        <select
          value={selectedBoard}
          onChange={(e) => handleBoardChange(e.target.value)}
          className="px-3 py-1.5 rounded-lg bg-app-panel border border-app-grid text-app-text font-bold text-xs focus:outline-none focus:border-app-cyan cursor-pointer"
        >
          {COMPILER_BOARDS.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name} ({b.chip})
            </option>
          ))}
        </select>
      </div>

      {/* Editor de Código con Pestañas main.cpp y platformio.ini */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-app-grid/60 pb-2">
          {/* Pestañas de Archivo */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveFileTab("cpp")}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 transition cursor-pointer ${
                activeFileTab === "cpp"
                  ? "bg-app-cyan text-slate-950 shadow-sm"
                  : "bg-app-bg text-app-muted hover:text-app-text hover:bg-app-panel"
              }`}
            >
              <FileCode className="w-3.5 h-3.5" />
              <span>src/main.cpp</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveFileTab("ini")}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 transition cursor-pointer ${
                activeFileTab === "ini"
                  ? "bg-app-cyan text-slate-950 shadow-sm"
                  : "bg-app-bg text-app-muted hover:text-app-text hover:bg-app-panel"
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              <span>platformio.ini</span>
            </button>
          </div>

          {/* Utilidades del Editor */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyCurrentFile}
              className="px-2.5 py-1 rounded-md border border-app-grid bg-app-bg hover:bg-app-panel text-app-muted hover:text-app-text text-[11px] font-mono flex items-center gap-1 transition cursor-pointer"
              title={translate("Copy file content")}
            >
              {copied ? <Check className="w-3 h-3 text-app-green" /> : <Copy className="w-3 h-3" />}
              <span>{copied ? translate("Copied") : translate("Copy")}</span>
            </button>

            <button
              type="button"
              onClick={handleResetToTemplate}
              className="px-2.5 py-1 rounded-md border border-app-grid bg-app-bg hover:bg-app-panel text-app-muted hover:text-app-orange text-[11px] font-mono flex items-center gap-1 transition cursor-pointer"
              title={translate("Reset current file to default template")}
            >
              <RotateCcw className="w-3 h-3" />
              <span>{translate("Reset Template")}</span>
            </button>
          </div>
        </div>

        {/* Textarea Editor */}
        <div className="relative rounded-xl border border-app-grid bg-app-bg overflow-hidden shadow-inner font-mono">
          <div className="flex items-center justify-between px-3 py-1.5 bg-app-panel/60 border-b border-app-grid/40 text-[10px] text-app-muted">
            <span>
              {activeFileTab === "cpp" ? "C++ Source File · PlatformIO Core" : "PlatformIO INI Config"}
            </span>
            <span>
              {activeFileTab === "cpp"
                ? `${mainCpp.split("\n").length} ${translate("lines")} · ${formatBytes(mainCpp.length)}`
                : `${platformioIni.split("\n").length} ${translate("lines")} · ${formatBytes(platformioIni.length)}`}
            </span>
          </div>

          <textarea
            value={activeFileTab === "cpp" ? mainCpp : platformioIni}
            onChange={(e) => {
              if (activeFileTab === "cpp") {
                setMainCpp(e.target.value);
              } else {
                setPlatformioIni(e.target.value);
              }
            }}
            onKeyDown={handleKeyDownTab}
            spellCheck={false}
            rows={14}
            className="w-full p-4 bg-transparent text-app-text font-mono text-xs leading-relaxed resize-y focus:outline-none focus:ring-1 focus:ring-app-cyan/50 selection:bg-app-cyan/20 scrollbar-thin"
          />
        </div>
      </div>

      {/* Botón Principal de Compilación */}
      <div className="pt-2">
        <button
          type="button"
          onClick={handleStartCompile}
          disabled={compileStatus === "dispatching" || compileStatus === "compiling"}
          className={`w-full py-3.5 px-4 rounded-xl font-bold text-xs flex flex-col items-center justify-center gap-1 transition cursor-pointer shadow-lg disabled:opacity-50 disabled:cursor-not-allowed ${
            compileStatus === "compiling" || compileStatus === "dispatching"
              ? "bg-app-bg border-2 border-app-grid text-app-muted"
              : "bg-app-orange hover:bg-app-orange/90 text-slate-950 font-bold shadow-app-orange/20"
          }`}
        >
          <div className="flex items-center gap-2 text-sm">
            <Cloud className="w-4 h-4" />
            <span>
              {compileStatus === "dispatching"
                ? translate("Dispatching GitHub Actions Workflow...")
                : compileStatus === "compiling"
                ? translate("Compiling Firmware in GitHub Actions Runner...")
                : `🚀 ${translate("Compile Online with GitHub Actions")}`}
            </span>
          </div>
          <span className="text-[10px] font-normal font-mono text-slate-900">
            {translate(
              "Executes PlatformIO 'pio run' in cloud runners and builds firmware.bin + merged.bin"
            )}
          </span>
        </button>
      </div>

      {/* Terminal de Logs de Compilación */}
      {compileLogs.length > 0 && (
        <div className="rounded-xl border border-app-grid bg-app-bg p-3.5 space-y-2 font-mono text-xs">
          <div className="flex items-center justify-between pb-1 border-b border-app-grid/50">
            <span className="text-app-muted flex items-center gap-1.5 text-[11px] uppercase tracking-wider font-bold">
              <Terminal className="w-3.5 h-3.5 text-app-cyan" />
              {translate("Compilation Logs & GitHub Output")}
            </span>
            {activeRunUrl && (
              <a
                href={activeRunUrl}
                target="_blank"
                rel="noreferrer"
                className="text-app-cyan hover:underline flex items-center gap-1 text-[11px]"
              >
                <span>{translate("View on GitHub Actions")}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>

          <div className="max-h-44 overflow-y-auto space-y-1 text-[11px] leading-relaxed text-app-text scrollbar-thin">
            {compileLogs.map((log, idx) => (
              <div
                key={idx}
                className={
                  log.includes("Error") || log.includes("❌")
                    ? "text-app-red font-bold"
                    : log.includes("✅") || log.includes("¡") || log.includes("OK")
                    ? "text-app-green font-semibold"
                    : "text-app-muted"
                }
              >
                {log}
              </div>
            ))}
            <div ref={terminalEndRef} />
          </div>
        </div>
      )}

      {/* Panel de Despliegue de Binarios Compilados */}
      {compileStatus === "success" && compiledBinaries.merged && (
        <div className="p-4 sm:p-5 rounded-xl border border-app-green/40 bg-app-green/10 space-y-4 animate-fadeIn">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-app-green/30">
            <div className="flex items-center gap-2 text-app-green font-bold text-xs font-mono">
              <CheckCircle2 className="w-4 h-4" />
              <span>{translate("Firmware Compiled Successfully!")}</span>
            </div>
            <span className="text-[11px] font-mono text-app-green">
              {formatBytes(compiledBinaries.merged.size)} (Merged 0x0000)
            </span>
          </div>

          <p className="text-xs text-app-text/90 font-mono leading-relaxed">
            {translate(
              "Your binaries are ready. You can load them directly into the USB Flasher, the Wireless OTA Updater, or download them to your device."
            )}
          </p>

          {/* Botones de Acción Directa */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
            {/* 1. Enviar a USB Flasher */}
            <button
              type="button"
              onClick={handleSendToFlasher}
              className="py-2.5 px-3 rounded-xl bg-app-orange hover:bg-app-orange/90 text-slate-950 font-bold font-mono text-xs flex items-center justify-center gap-2 transition cursor-pointer shadow-sm"
            >
              <Flame className="w-4 h-4" />
              <span>{translate("Load into USB Flasher")}</span>
            </button>

            {/* 2. Enviar a OTA Updater */}
            {onLoadBinaryToOta && compiledBinaries.otaFile && (
              <button
                type="button"
                onClick={handleSendToOta}
                className="py-2.5 px-3 rounded-xl bg-app-green hover:bg-app-green/90 text-slate-950 font-bold font-mono text-xs flex items-center justify-center gap-2 transition cursor-pointer shadow-sm"
              >
                <Wifi className="w-4 h-4" />
                <span>{translate("Load into OTA Updater")}</span>
              </button>
            )}

            {/* 3. Descargar Merged .bin */}
            <button
              type="button"
              onClick={() => handleDownloadBinary(true)}
              className="py-2.5 px-3 rounded-xl border border-app-grid bg-app-bg hover:bg-app-panel text-app-text font-mono text-xs flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-app-cyan" />
              <span>{translate("Download Merged (.bin)")}</span>
            </button>

            {/* 4. Descargar App .bin */}
            <button
              type="button"
              onClick={() => handleDownloadBinary(false)}
              className="py-2.5 px-3 rounded-xl border border-app-grid bg-app-bg hover:bg-app-panel text-app-text font-mono text-xs flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-app-green" />
              <span>{translate("Download App (.bin)")}</span>
            </button>
          </div>
        </div>
      )}

      {/* Pie de Tarjeta */}
      <div className="pt-3 border-t border-app-grid/60 flex items-center justify-between text-xs text-app-muted font-mono">
        <span>{translate("PlatformIO Core Engine · GitHub Actions workflow_dispatch")}</span>
        <span className="text-app-orange font-semibold">{translate("100% Cloud Native")}</span>
      </div>
    </div>
  );
}
