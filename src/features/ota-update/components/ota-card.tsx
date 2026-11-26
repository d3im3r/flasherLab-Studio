"use client";

import { useState } from "react";
import { Wifi, Upload, CheckCircle, AlertCircle } from "lucide-react";
import { useOta } from "../hooks/use-ota";

interface OtaCardProps {
  onLog: (msg: string) => void;
}

export function OtaCard({ onLog }: OtaCardProps) {
  const [ip, setIp] = useState("192.168.1.150");
  const [endpoint, setEndpoint] = useState("/update");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const { status, percentage, error, uploadOta } = useOta(onLog);
  const isUploading = status === "uploading";

  const handleStartOta = async () => {
    if (!selectedFile) return;
    await uploadOta(ip, selectedFile, endpoint);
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

          {status === "success" && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono bg-app-green/15 text-app-green border border-app-green/40 font-semibold">
              <CheckCircle className="w-3.5 h-3.5" /> OTA OK
            </span>
          )}
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-app-red/15 border border-app-red/30 text-app-red text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="sm:col-span-2">
              <label htmlFor="esp32-ip" className="block text-xs text-app-muted mb-1">IP Local del ESP32:</label>
              <input
                id="esp32-ip"
                type="text"
                value={ip}
                onChange={(e) => setIp(e.target.value)}
                placeholder="192.168.1.100 o microros.local"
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
            <span className="block text-xs text-app-muted mb-1">Archivo Firmware para OTA (.bin):</span>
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
          disabled={!selectedFile || isUploading || !ip.trim()}
          className="w-full py-3 px-4 rounded-xl bg-app-cyan hover:bg-app-cyan/90 active:bg-app-cyan/80 text-[#FFFFFF] font-bold text-xs flex items-center justify-center gap-2 transition shadow-[0_0_20px_rgba(8,145,178,0.25)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <Wifi className="w-4 h-4" />
          {isUploading ? `Cargando OTA (${percentage}%)...` : "Actualizar Firmware por Wi-Fi"}
        </button>
      </div>
    </div>
  );
}
