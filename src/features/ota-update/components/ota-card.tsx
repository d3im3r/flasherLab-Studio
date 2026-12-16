"use client";

import { useState, useSyncExternalStore } from "react";
import {
  Wifi,
  Upload,
  CheckCircle,
  AlertCircle,
  Code,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  Radio,
  AlertTriangle,
  Globe,
  ShieldCheck,
} from "lucide-react";
import { useOta } from "../hooks/use-ota";
import { formatBytes } from "@/shared/lib/utils";
import { useLanguage } from "@/features/language";
import { OtaConfirmModal } from "./ota-confirm-modal";

interface OtaCardProps {
  onLog: (msg: string, type?: "stdout" | "system" | "error") => void;
  selectedFile?: File | null;
  onFileChange?: (file: File | null) => void;
}

const ESP32_OTA_CODE_SNIPPET = `// === Código OTA para añadir a tu sketch de Arduino / PlatformIO con micro-ROS ===
#include <WiFi.h>
#include <WebServer.h>
#include <Update.h>

WebServer otaServer(80);

void setupOTA() {
  // Manejo de preflight CORS y Private Network Access de navegadores
  otaServer.on("/update", HTTP_OPTIONS, []() {
    otaServer.sendHeader("Access-Control-Allow-Origin", "*");
    otaServer.sendHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
    otaServer.sendHeader("Access-Control-Allow-Headers", "Content-Type, Origin, Accept");
    otaServer.sendHeader("Access-Control-Allow-Private-Network", "true");
    otaServer.send(200, "text/plain", "OK");
  });

  // Endpoint de recepción del binario de firmware
  otaServer.on("/update", HTTP_POST, []() {
    otaServer.sendHeader("Access-Control-Allow-Origin", "*");
    otaServer.sendHeader("Connection", "close");
    otaServer.send(200, "text/plain", (Update.hasError()) ? "FAIL" : "OK");
    delay(500);
    ESP.restart();
  }, []() {
    HTTPUpload& upload = otaServer.upload();
    if (upload.status == UPLOAD_FILE_START) {
      Serial.printf("[OTA] Inicio de actualización: %s\\n", upload.filename.c_str());
      if (!Update.begin(UPDATE_SIZE_UNKNOWN)) {
        Update.printError(Serial);
      }
    } else if (upload.status == UPLOAD_FILE_WRITE) {
      if (Update.write(upload.buf, upload.currentSize) != upload.currentSize) {
        Update.printError(Serial);
      }
    } else if (upload.status == UPLOAD_FILE_END) {
      if (Update.end(true)) {
        Serial.printf("[OTA] Firmware grabado: %u bytes. Reiniciando...\\n", upload.totalSize);
      } else {
        Update.printError(Serial);
      }
    }
  });

  otaServer.begin();
  Serial.print("[OTA] Servidor listo en http://");
  Serial.print(WiFi.localIP());
  Serial.println("/update");
}

// En tu loop() principal, llama a:
// otaServer.handleClient();
`;

const emptySubscribe = () => () => {};
function getIsHttpsOrigin(): boolean {
  return typeof window !== "undefined" && window.location.protocol === "https:";
}
function getServerIsHttpsOrigin(): boolean {
  return false;
}

export function OtaCard({
  onLog,
  selectedFile: propsSelectedFile,
  onFileChange,
}: OtaCardProps) {
  const { translate } = useLanguage();
  const isHttpsOrigin = useSyncExternalStore(
    emptySubscribe,
    getIsHttpsOrigin,
    getServerIsHttpsOrigin
  );
  const [ip, setIp] = useState("192.168.1.19");
  const [endpoint, setEndpoint] = useState("/update");
  const [proxyOverride, setProxyOverride] = useState<boolean | null>(null);
  const useProxy = proxyOverride ?? !isHttpsOrigin;
  const [showCodeGuide, setShowCodeGuide] = useState(false);
  const [copied, setCopied] = useState(false);
  const [localFile, setLocalFile] = useState<File | null>(null);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [pingStatus, setPingStatus] = useState<
    "idle" | "checking" | "online" | "offline"
  >("idle");

  const currentFile =
    propsSelectedFile !== undefined ? propsSelectedFile : localFile;
  const setFile = (f: File | null) => {
    setLocalFile(f);
    onFileChange?.(f);
  };

  const { status, percentage, error, uploadOta } = useOta(onLog);
  const isUploading = status === "uploading";

  const isMergedFile = Boolean(
    currentFile && currentFile.name.toLowerCase().includes("merged")
  );

  const handleStartOta = async () => {
    if (!currentFile) return;
    setIsConfirmOpen(true);
  };

  const handleCopyCode = async () => {
    await navigator.clipboard.writeText(ESP32_OTA_CODE_SNIPPET);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCheckConnection = async () => {
    if (!ip.trim()) return;
    setPingStatus("checking");
    const cleanIp = ip.trim().replace(/^http:\/\//, "").replace(/\/$/, "");
    try {
      if (useProxy) {
        const res = await fetch(
          `/api/ota?target=${encodeURIComponent(`http://${cleanIp}/`)}`
        );
        const data = await res.json();
        if (data.online) {
          setPingStatus("online");
          onLog(
            `[OTA] ESP32 respondiendo correctamente en http://${cleanIp}/`,
            "system"
          );
        } else {
          setPingStatus("offline");
          onLog(
            `[OTA Error] ${data.error || `No se pudo conectar con el ESP32 en ${cleanIp}.`}`,
            "error"
          );
        }
      } else {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 2500);
        const res = await fetch(`http://${cleanIp}/`, {
          method: "GET",
          signal: controller.signal,
        });
        clearTimeout(timeout);
        if (res.ok) {
          setPingStatus("online");
          onLog(
            `[OTA] ESP32 respondiendo en modo directo en http://${cleanIp}/`,
            "system"
          );
        } else {
          setPingStatus("offline");
          onLog(
            `[OTA Error] ESP32 respondió HTTP ${res.status} en ${cleanIp}.`,
            "error"
          );
        }
      }
    } catch {
      setPingStatus("offline");
      onLog(
        useProxy
          ? `[OTA Error] Error al verificar la IP ${cleanIp} vía proxy.`
          : `[OTA Error] No se pudo verificar http://${cleanIp}/ en modo directo (revisa Red Local o permiso de Contenido no seguro en el navegador).`,
        "error"
      );
    }
  };

  return (
    <div className="rounded-2xl border border-app-grid bg-app-panel p-4 sm:p-6 lg:p-7 shadow-xl backdrop-blur flex flex-col space-y-6 w-full">
      {/* Barra Superior de Estado y Título */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-app-grid/60">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-app-green/15 border border-app-green/30 flex items-center justify-center text-app-green shrink-0 shadow-sm">
            <Wifi className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm sm:text-base font-bold text-app-text">
                {translate("3. Wireless OTA Updates")}
              </span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-app-green/15 text-app-green border border-app-green/30 font-semibold">
                Wi-Fi Local
              </span>
            </div>
            <p className="text-xs text-app-muted">
              {translate("Remote firmware update without cables or manual reboot via HTTP POST /update")}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCodeGuide(!showCodeGuide)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-app-grid bg-app-bg hover:bg-app-panel text-xs font-mono text-app-muted hover:text-app-text transition cursor-pointer"
            title={translate("ESP32 Code")}
          >
            <Code className="w-3.5 h-3.5 text-app-cyan" />
            <span>{translate("ESP32 Code")}</span>
            {showCodeGuide ? (
              <ChevronUp className="w-3 h-3" />
            ) : (
              <ChevronDown className="w-3 h-3" />
            )}
          </button>

          {status === "success" && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono bg-app-green/15 text-app-green border border-app-green/40 font-semibold">
              <CheckCircle className="w-3.5 h-3.5" /> OTA OK
            </span>
          )}
        </div>
      </div>

      {/* Guía Desplegable con Código para el ESP32 */}
      {showCodeGuide && (
        <div className="p-4 rounded-xl bg-app-bg border border-app-grid text-xs space-y-2.5 animate-fadeIn">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-app-text font-mono text-xs">
              {translate("Arduino / PlatformIO code to enable the OTA server:")}
            </span>
            <button
              type="button"
              onClick={handleCopyCode}
              className="flex items-center gap-1.5 text-xs font-mono text-app-cyan hover:underline cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-app-green" />
                  <span className="text-app-green font-semibold">{translate("Copied")}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>{translate("Copy Code")}</span>
                </>
              )}
            </button>
          </div>
          <pre className="text-[11px] font-mono bg-[#08101a] text-gray-200 p-3 rounded-lg border border-app-grid/50 overflow-x-auto max-h-52 leading-relaxed">
            {ESP32_OTA_CODE_SNIPPET}
          </pre>
        </div>
      )}

      {/* Alerta de Error OTA */}
      {error && (
        <div className="p-3.5 rounded-xl bg-app-red/15 border border-app-red/30 text-app-red text-xs flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="leading-relaxed">{error}</span>
        </div>
      )}

      {/* Estructura Showcase 12 Columnas (Exacta a Tarjeta 4) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Columna Izquierda: Parámetros de Red, Archivo y Opciones (7 Cols) */}
        <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            {/* IP y Endpoint en Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="esp32-ip"
                    className="text-xs font-semibold text-app-text flex items-center gap-1.5"
                  >
                    <Globe className="w-3.5 h-3.5 text-app-cyan" />
                    {translate("ESP32 Local IP:")}
                  </label>
                  <button
                    type="button"
                    onClick={handleCheckConnection}
                    disabled={pingStatus === "checking" || !ip.trim()}
                    className="text-[11px] font-mono text-app-cyan hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <Radio className="w-3 h-3" />
                    <span>
                      {pingStatus === "checking"
                        ? translate("Checking...")
                        : pingStatus === "online"
                        ? translate("Online ✓")
                        : pingStatus === "offline"
                        ? translate("No response ✗")
                        : translate("Check connection (Ping)")}
                    </span>
                  </button>
                </div>
                <input
                  id="esp32-ip"
                  type="text"
                  value={ip}
                  onChange={(e) => {
                    setIp(e.target.value);
                    setPingStatus("idle");
                  }}
                  placeholder="192.168.1.19"
                  className="w-full bg-app-bg border border-app-grid rounded-xl px-3.5 py-2.5 text-app-text text-xs font-mono focus:border-app-cyan focus:outline-none transition shadow-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="ota-endpoint"
                  className="text-xs font-semibold text-app-text block"
                >
                  {translate("OTA Endpoint:")}
                </label>
                <input
                  id="ota-endpoint"
                  type="text"
                  value={endpoint}
                  onChange={(e) => setEndpoint(e.target.value)}
                  placeholder="/update"
                  className="w-full bg-app-bg border border-app-grid rounded-xl px-3.5 py-2.5 text-app-text text-xs font-mono focus:border-app-cyan focus:outline-none transition shadow-sm"
                />
              </div>
            </div>

            {/* Selector de Archivo Firmware OTA */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-app-text flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-app-green" />
                  {translate("Application Binary File (.bin):")}
                </span>
                <span className="text-[11px] text-app-muted font-mono">
                  {translate("Use firmware.bin (pure app binary, not merged)")}
                </span>
              </div>

              <label className="flex items-center justify-between gap-3 w-full py-3 px-4 rounded-xl bg-app-bg border border-dashed border-app-grid hover:border-app-green cursor-pointer text-xs text-app-text transition shadow-sm">
                <span className="truncate font-mono">
                  {currentFile ? currentFile.name : translate("Select .bin file...")}
                </span>
                <Upload className="w-4 h-4 text-app-green shrink-0" />
                <input
                  type="file"
                  accept=".bin"
                  onChange={(e) => {
                    if (e.target.files?.[0]) setFile(e.target.files[0]);
                  }}
                  className="hidden"
                />
              </label>
            </div>

            {/* Advertencia si el usuario selecciona firmware-merged.bin */}
            {isMergedFile && (
              <div className="p-3.5 rounded-xl bg-app-orange/15 border border-app-orange/40 text-app-orange text-xs flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold text-xs">
                    {translate("Incompatible OTA file detected")}
                  </p>
                  <p className="text-[11px] leading-relaxed text-app-muted">
                    {translate("You selected a merged image (4MB full dump with bootloader and partitions). For Wi-Fi updates select the pure firmware.bin file.")}
                  </p>
                </div>
              </div>
            )}

            {/* Checkbox Proxy Local */}
            <div className="pt-1">
              <label className="flex items-center gap-2.5 cursor-pointer text-xs text-app-muted hover:text-app-text select-none">
                <input
                  type="checkbox"
                  id="ota-proxy"
                  checked={useProxy}
                  onChange={(e) => setProxyOverride(e.target.checked)}
                  disabled={isUploading}
                  className="rounded border-app-grid text-app-green focus:ring-0 bg-app-bg cursor-pointer"
                />
                <span>
                  {translate("Use flasherLab Local Proxy (recommended, bypasses CORS and private network blocks in Chrome/Edge)")}
                </span>
              </label>
            </div>
          </div>

          {/* Tips OTA */}
          <div className="text-[11px] text-app-muted font-mono flex items-center gap-2 pt-2 border-t border-app-grid/50">
            <Radio className="w-3.5 h-3.5 text-app-green shrink-0" />
            <span>
              {translate("Make sure your computer and ESP32 are connected to the same Wi-Fi network or to the flasherLab-Setup access point.")}
            </span>
          </div>
        </div>

        {/* Columna Derecha: Panel de Despliegue Inalámbrico & Acción (5 Cols) */}
        <div className="lg:col-span-5 flex flex-col justify-between bg-app-panel rounded-2xl border border-app-grid p-4 sm:p-5 space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-app-grid/50">
              <span className="text-xs font-bold uppercase tracking-wider text-app-text font-mono flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-app-green" />
                {translate("Wireless Deployment")}
              </span>
              <span className="text-[11px] font-mono text-app-green font-bold">
                Wi-Fi OTA
              </span>
            </div>

            {/* Resumen Técnico */}
            <div className="space-y-2 text-xs font-mono bg-app-bg/80 p-3.5 rounded-xl border border-app-grid/70 text-app-muted">
              <div className="flex justify-between items-center">
                <span>{translate("IP Address:")}</span>
                <span className="text-app-text font-bold">{ip || translate("Unassigned")}</span>
              </div>
              <div className="flex justify-between items-center">
                <span>{translate("OTA Endpoint:")}</span>
                <span className="text-app-cyan font-semibold">{endpoint}</span>
              </div>
              <div className="flex justify-between items-center">
                <span>{translate("Selected File:")}</span>
                <span className="text-app-text font-bold truncate max-w-[160px]">
                  {currentFile ? currentFile.name : translate("None")}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span>{translate("Total Size:")}</span>
                <span className="text-app-green font-semibold">
                  {currentFile ? formatBytes(currentFile.size) : "0 KB"}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span>{translate("Anti-CORS Proxy:")}</span>
                <span className="text-app-primary font-semibold">
                  {useProxy ? translate("Enabled (Proxy active)") : translate("Direct (No proxy)")}
                </span>
              </div>
            </div>

            {/* Barra de Progreso OTA en Vivo */}
            {isUploading && (
              <div className="space-y-2 p-3.5 rounded-xl bg-app-bg border border-app-green/40 animate-fadeIn">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-app-green font-semibold">
                    {translate("Sending firmware blocks over Wi-Fi...")}
                  </span>
                  <span className="font-bold text-app-green text-sm">{percentage}%</span>
                </div>
                <div className="w-full bg-app-panel rounded-full h-3 overflow-hidden border border-app-grid">
                  <div
                    className="bg-gradient-to-r from-app-cyan to-app-green h-3 rounded-full transition-all duration-150"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Botón de Acción Prominente */}
          <div className="pt-2">
            <button
              type="button"
              onClick={handleStartOta}
              disabled={!currentFile || isUploading || !ip.trim() || isMergedFile}
              className={`w-full py-3 px-4 rounded-xl font-bold text-xs flex flex-col items-center justify-center gap-1 transition cursor-pointer shadow-md disabled:opacity-40 disabled:cursor-not-allowed ${
                !currentFile || isUploading || !ip.trim() || isMergedFile
                  ? "bg-app-bg border-2 border-app-grid text-app-muted cursor-not-allowed"
                  : "bg-app-green hover:bg-app-green/90 text-slate-950 font-bold"
              }`}
            >
              <div className="flex items-center gap-2 text-sm">
                <Wifi className="w-4 h-4" />
                <span>
                  {isUploading
                    ? `${translate("Uploading OTA Firmware")} (${percentage}%)...`
                    : `📡 ${translate("Update Firmware via Wi-Fi")}`}
                </span>
              </div>
              <span
                className={`text-[10px] font-normal font-mono ${
                  !currentFile || isUploading || !ip.trim() || isMergedFile
                    ? "text-app-muted"
                    : "text-slate-900"
                }`}
              >
                {!currentFile
                  ? translate("Select a .bin file or send it from the Catalog")
                  : isMergedFile
                  ? translate("Merged file not valid for OTA")
                  : translate("Sends binary wirelessly without manual reboot")}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Pie de Tarjeta */}
      <div className="pt-3 border-t border-app-grid/60 flex items-center justify-between text-xs text-app-muted font-mono">
        <span>{translate("OTA HTTP /update Protocol · Direct Wi-Fi Flashing")}</span>
        <span className="text-app-green font-semibold">100% Plug & Play</span>
      </div>

      {/* Modal de Confirmación Previo a OTA */}
      <OtaConfirmModal
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={() => {
          setIsConfirmOpen(false);
          if (currentFile) {
            uploadOta(ip, currentFile, endpoint, useProxy);
          }
        }}
        ip={ip}
        endpoint={endpoint}
        file={currentFile}
        useProxy={useProxy}
      />
    </div>
  );
}
