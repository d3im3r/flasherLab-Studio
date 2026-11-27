"use client";

import { useState } from "react";
import { Wifi, Upload, CheckCircle, AlertCircle, Code, ChevronDown, ChevronUp, Copy, Check, Radio, AlertTriangle } from "lucide-react";
import { useOta } from "../hooks/use-ota";

interface OtaCardProps {
  onLog: (msg: string, type?: "stdout" | "system" | "error") => void;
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

export function OtaCard({ onLog }: OtaCardProps) {
  const [ip, setIp] = useState("192.168.1.19");
  const [endpoint, setEndpoint] = useState("/update");
  const [useProxy, setUseProxy] = useState(true);
  const [showCodeGuide, setShowCodeGuide] = useState(false);
  const [copied, setCopied] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [pingStatus, setPingStatus] = useState<"idle" | "checking" | "online" | "offline">("idle");

  const { status, percentage, error, uploadOta } = useOta(onLog);
  const isUploading = status === "uploading";

  const isMergedFile = Boolean(selectedFile && selectedFile.name.toLowerCase().includes("merged"));

  const handleStartOta = async () => {
    if (!selectedFile) return;
    await uploadOta(ip, selectedFile, endpoint, useProxy);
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
      const res = await fetch(`/api/ota?target=${encodeURIComponent(`http://${cleanIp}/`)}`);
      const data = await res.json();
      if (data.online) {
        setPingStatus("online");
        onLog(`[OTA] ESP32 respondiendo correctamente en http://${cleanIp}/`, "system");
      } else {
        setPingStatus("offline");
        onLog(`[OTA Error] No se pudo conectar con el ESP32 en ${cleanIp}.`, "error");
      }
    } catch {
      setPingStatus("offline");
      onLog(`[OTA Error] Error al verificar la IP ${cleanIp}.`, "error");
    }
  };

  return (
    <div className="rounded-xl border border-app-grid bg-app-panel p-5 shadow-xl backdrop-blur flex flex-col justify-between h-full">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-app-grid/60">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-app-cyan/15 border border-app-cyan/30 flex items-center justify-center text-app-cyan">
              <Wifi className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-app-text">3. Actualizaciones OTA (Wi-Fi)</h2>
              <p className="text-xs text-app-muted">Actualización sin cables en tu red local</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCodeGuide(!showCodeGuide)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-app-grid bg-app-bg hover:bg-app-panel text-[11px] font-mono text-app-muted hover:text-app-text transition cursor-pointer"
              title="Ver código C++ para el ESP32"
            >
              <Code className="w-3.5 h-3.5 text-app-cyan" />
              <span>Código ESP32</span>
              {showCodeGuide ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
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
          <div className="mt-3 p-3 rounded-lg bg-app-bg border border-app-grid/80 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-app-text font-mono text-[11px]">
                Código Arduino / PlatformIO para habilitar OTA:
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="flex items-center gap-1 text-[11px] font-mono text-app-cyan hover:underline cursor-pointer"
              >
                {copied ? <Check className="w-3 h-3 text-app-green" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? "Copiado" : "Copiar"}</span>
              </button>
            </div>
            <pre className="text-[10px] font-mono bg-app-panel p-2.5 rounded border border-app-grid/50 overflow-x-auto text-app-muted max-h-48 leading-relaxed">
              {ESP32_OTA_CODE_SNIPPET}
            </pre>
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-app-red/15 border border-app-red/30 text-app-red text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="sm:col-span-2">
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="esp32-ip" className="block text-xs text-app-muted">IP Local del ESP32:</label>
                <button
                  type="button"
                  onClick={handleCheckConnection}
                  disabled={pingStatus === "checking" || !ip.trim()}
                  className="text-[10px] font-mono text-app-cyan hover:underline cursor-pointer flex items-center gap-1"
                >
                  <Radio className="w-3 h-3" />
                  <span>
                    {pingStatus === "checking"
                      ? "Verificando..."
                      : pingStatus === "online"
                      ? "En línea ✓"
                      : pingStatus === "offline"
                      ? "No responde ✗"
                      : "Verificar conexión"}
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
                className="w-full bg-app-bg border border-app-grid rounded px-3 py-1.5 text-app-text text-xs font-mono focus:border-app-cyan focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="ota-endpoint" className="block text-xs text-app-muted mb-1">Endpoint:</label>
              <input
                id="ota-endpoint"
                type="text"
                value={endpoint}
                onChange={(e) => setEndpoint(e.target.value)}
                placeholder="/update"
                className="w-full bg-app-bg border border-app-grid rounded px-3 py-1.5 text-app-text text-xs font-mono focus:border-app-cyan focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="block text-xs text-app-muted">Archivo Firmware para OTA (.bin):</span>
              <span className="text-[10px] text-app-muted font-mono">Usa <strong>firmware.bin</strong>, no merged</span>
            </div>
            <label className="flex items-center justify-between gap-2 w-full py-2.5 px-3.5 rounded-xl bg-app-bg border border-dashed border-app-grid hover:border-app-cyan cursor-pointer text-xs text-app-text transition">
              <span className="truncate">
                {selectedFile ? selectedFile.name : "Seleccionar firmware.bin..."}
              </span>
              <Upload className="w-4 h-4 text-app-cyan shrink-0" />
              <input
                type="file"
                accept=".bin"
                onChange={(e) => {
                  if (e.target.files?.[0]) setSelectedFile(e.target.files[0]);
                }}
                className="hidden"
              />
            </label>
          </div>

          {/* Advertencia si el usuario selecciona firmware-merged.bin para OTA */}
          {isMergedFile && (
            <div className="p-3 rounded-lg bg-app-orange/15 border border-app-orange/40 text-app-orange text-xs flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold text-[11px]">Archivo incompatible con OTA detectado</p>
                <p className="text-[11px] leading-relaxed text-app-muted">
                  Has seleccionado un archivo <code>merged</code> (volcado total de 4MB con bootloader y particiones).
                  Para actualizar por Wi-Fi debes seleccionar el archivo <strong>firmware.bin</strong> ubicado en:
                  <br />
                  <code className="text-app-text">.pio/build/denky32/firmware.bin</code>
                </p>
              </div>
            </div>
          )}

          {/* Opción de Proxy Local */}
          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="ota-proxy"
              checked={useProxy}
              onChange={(e) => setUseProxy(e.target.checked)}
              disabled={isUploading}
              className="rounded border-app-grid text-app-cyan focus:ring-0 bg-app-bg cursor-pointer"
            />
            <label htmlFor="ota-proxy" className="text-xs text-app-muted cursor-pointer select-none">
              Usar Proxy Local (recomendado, elude bloqueos de CORS y red privada en Chrome)
            </label>
          </div>

          {isUploading && (
            <div className="space-y-1.5 p-3 rounded-lg bg-app-bg border border-app-cyan/40">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-app-cyan">Enviando por Wi-Fi...</span>
                <span className="font-bold text-app-cyan">{percentage}%</span>
              </div>
              <div className="w-full bg-app-panel rounded-full h-2.5 overflow-hidden border border-app-grid">
                <div
                  className="bg-gradient-to-r from-app-cyan to-app-green h-2.5 rounded-full transition-all duration-150"
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="mt-5 pt-3 border-t border-app-grid/60">
        <button
          onClick={handleStartOta}
          disabled={!selectedFile || isUploading || !ip.trim() || isMergedFile}
          className="w-full py-3 px-4 rounded-xl bg-app-cyan hover:bg-app-cyan/90 active:bg-app-cyan/80 text-[#0B1727] font-bold text-xs flex items-center justify-center gap-2 transition shadow-[0_0_20px_rgba(8,145,178,0.25)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <Wifi className="w-4 h-4" />
          {isUploading ? `Cargando OTA (${percentage}%)...` : "Actualizar Firmware por Wi-Fi"}
        </button>
      </div>
    </div>
  );
}
