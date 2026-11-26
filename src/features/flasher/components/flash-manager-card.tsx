"use client";

import { useState } from "react";
import { Upload, Flame, Trash2, FileCheck, AlertTriangle, CheckCircle2, RotateCcw, ChevronDown, ChevronUp, Sparkles } from "lucide-react";
import type { FlashFileEntry } from "../types";
import type { WebSerialPort } from "@/features/connection/types";
import { useFlasher } from "../hooks/use-flasher";
import { formatBytes, toHex } from "@/shared/lib/utils";

interface FlashManagerCardProps {
  isConnected: boolean;
  getPort: () => WebSerialPort | null;
  prepareForFlashing?: () => Promise<WebSerialPort | null>;
  resumeAfterFlashing?: () => Promise<void>;
  baudRate?: number;
  onLog: (msg: string, type?: "stdout" | "system" | "error") => void;
  files: FlashFileEntry[];
  onAddFile: (file: FlashFileEntry) => void;
  onRemoveFile: (id: string) => void;
  onUpdateAddress?: (id: string, address: number) => void;
  onHardwareReset?: () => void;
}

export function FlashManagerCard({
  isConnected,
  getPort,
  prepareForFlashing,
  resumeAfterFlashing,
  baudRate = 460800,
  onLog,
  files,
  onAddFile,
  onRemoveFile,
  onUpdateAddress,
  onHardwareReset,
}: FlashManagerCardProps) {
  const {
    status,
    progress,
    error,
    eraseAll,
    setEraseAll,
    flashFiles,
    resetStatus,
  } = useFlasher({
    getPort,
    prepareForFlashing,
    resumeAfterFlashing,
    baudRate,
    onLog,
  });

  // Por defecto el modo Merged (0x0000)
  const [inputAddress, setInputAddress] = useState<string>("0x0000");
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);

  const isFlashing = status === "writing" || status === "erasing" || status === "verifying";

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const buffer = await file.arrayBuffer();
      const uint8 = new Uint8Array(buffer);
      const num = parseInt(inputAddress, 16);
      const parsedAddr = isNaN(num) ? 0x0000 : num;

      const newEntry: FlashFileEntry = {
        id: Math.random().toString(36).substring(7),
        name: file.name,
        size: file.size,
        data: uint8,
        address: parsedAddr,
      };

      onAddFile(newEntry);
      onLog(`[Archivo Cargado] ${file.name} (${formatBytes(file.size)}) listo en offset ${toHex(parsedAddr)}`, "system");
      resetStatus();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      onLog(`[Error Carga] No se pudo leer el archivo: ${msg}`, "error");
    } finally {
      e.target.value = "";
    }
  };

  const handleResetClick = () => {
    if (onHardwareReset) {
      onHardwareReset();
    }
  };

  return (
    <div className="rounded-xl border border-app-grid bg-app-panel p-5 shadow-xl backdrop-blur flex flex-col justify-between h-full">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-app-grid/60">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-app-cyan/15 border border-app-cyan/30 flex items-center justify-center text-app-cyan">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-app-text">2. Flasheador Web (esptool-js)</h2>
              <p className="text-xs text-app-muted">Graba binarios (.bin) directo a la Flash</p>
            </div>
          </div>

          {/* Botón de Reset Hardware rápido en la tarjeta del flasheador */}
          {isConnected && onHardwareReset && (
            <button
              onClick={handleResetClick}
              disabled={isFlashing}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-app-orange/40 bg-app-orange/10 hover:bg-app-orange/20 text-app-orange text-xs font-mono font-medium transition cursor-pointer disabled:opacity-50"
              title="Reiniciar microcontrolador ESP32 físicamente"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset ESP32</span>
            </button>
          )}
        </div>

        {/* Zona Prominente del MODO MERGED (0x0000) */}
        <div className="mt-4 p-4 rounded-xl border-2 border-app-cyan/60 bg-app-cyan/5 shadow-md">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-app-cyan" />
              <span className="text-xs font-bold font-mono uppercase tracking-wider text-app-text">
                Binario Unificado (Merged 0x0000)
              </span>
              <span className="text-[10px] bg-app-green/20 text-app-green border border-app-green/40 px-2 py-0.5 rounded-full font-mono font-semibold">
                RECOMENDADO
              </span>
            </div>
            <span className="text-xs font-mono text-app-cyan font-bold bg-app-cyan/15 px-2 py-0.5 rounded border border-app-cyan/30">
              0x0000
            </span>
          </div>
          <p className="text-xs text-app-muted leading-relaxed">
            Modo recomendado: graba en un solo archivo el bootloader, particiones y tu firmware sin errores de arranque.
          </p>
        </div>

        {/* Selector de Dirección Personalizada (Desplegable) */}
        <div className="mt-3 border border-app-grid/50 rounded-lg overflow-hidden">
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="w-full px-3 py-2 bg-app-bg/50 hover:bg-app-bg text-left text-xs font-mono text-app-muted flex items-center justify-between transition cursor-pointer"
          >
            <span>Direcciones manuales (Avanzado)</span>
            {showAdvanced ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
          {showAdvanced && (
            <div className="p-3 bg-app-bg/25 border-t border-app-grid/50 space-y-2">
              <div className="flex items-center gap-2">
                <label htmlFor="custom-offset-input" className="text-xs text-app-muted shrink-0">Offset Flash:</label>
                <input
                  id="custom-offset-input"
                  type="text"
                  value={inputAddress}
                  onChange={(e) => setInputAddress(e.target.value)}
                  placeholder="0x0000 o 0x10000"
                  className="bg-app-panel border border-app-grid rounded px-2.5 py-1 text-xs font-mono text-app-text w-32 focus:border-app-cyan focus:outline-none"
                />
              </div>
              <p className="text-[11px] text-app-muted">
                Offsets comunes: <code>0x0000</code> (Merged), <code>0x1000</code> (Bootloader ESP32 clásico), <code>0x8000</code> (Particiones), <code>0x10000</code> (Firmware App).
              </p>
            </div>
          )}
        </div>

        {/* Selector de Archivo (.bin) con Estilo Destacado */}
        <div className="mt-4">
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-app-grid hover:border-app-cyan/70 rounded-xl p-4 cursor-pointer bg-app-bg/40 hover:bg-app-panel/60 transition group">
            <Upload className="w-5 h-5 text-app-cyan group-hover:scale-110 transition" />
            <span className="mt-2 text-xs font-medium text-app-text">Subir firmware-merged.bin</span>
            <span className="text-[11px] text-app-muted mt-0.5">o cualquier binario .bin para ESP32</span>
            <input
              type="file"
              accept=".bin"
              onChange={handleFileUpload}
              disabled={isFlashing}
              className="hidden"
            />
          </label>
        </div>

        {/* Lista de Archivos en Cola */}
        <div className="mt-4 space-y-2">
          <p className="text-[11px] font-mono text-app-muted uppercase tracking-wider">
            Archivos en cola ({files.length}):
          </p>
          {files.length === 0 ? (
            <div className="p-3 rounded-lg border border-app-grid/40 bg-app-bg/30 text-xs text-app-muted text-center font-mono">
              Ningún archivo cargado. Sube tu binario para flashear.
            </div>
          ) : (
            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              {files.map((file) => (
                <div
                  key={file.id}
                  className="flex items-center justify-between p-2 rounded-lg bg-app-bg border border-app-grid text-xs font-mono"
                >
                  <div className="flex items-center gap-2 truncate">
                    <FileCheck className="w-4 h-4 text-app-green shrink-0" />
                    <span className="truncate text-app-text font-medium">{file.name}</span>
                    <span className="text-[10px] text-app-muted">({formatBytes(file.size)})</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {onUpdateAddress ? (
                      <input
                        type="text"
                        defaultValue={toHex(file.address)}
                        onBlur={(e) => {
                          const val = parseInt(e.target.value, 16);
                          if (!isNaN(val)) onUpdateAddress(file.id, val);
                        }}
                        className="bg-app-panel text-app-cyan text-[11px] px-1.5 py-0.5 rounded border border-app-grid/60 w-20 text-center font-mono focus:border-app-cyan focus:outline-none"
                      />
                    ) : (
                      <span className="text-app-cyan font-bold bg-app-cyan/10 px-1.5 py-0.5 rounded border border-app-cyan/20">
                        {toHex(file.address)}
                      </span>
                    )}
                    <button
                      onClick={() => onRemoveFile(file.id)}
                      disabled={isFlashing}
                      className="p-1 hover:text-app-red text-app-muted transition cursor-pointer"
                      title="Eliminar de la cola"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Opción de Borrado Completo */}
        <div className="mt-4 flex items-center gap-2">
          <input
            type="checkbox"
            id="erase-flash"
            checked={eraseAll}
            onChange={(e) => setEraseAll(e.target.checked)}
            disabled={isFlashing}
            className="rounded border-app-grid text-app-cyan focus:ring-0 bg-app-bg cursor-pointer"
          />
          <label htmlFor="erase-flash" className="text-xs text-app-muted cursor-pointer select-none">
            Borrar memoria Flash completa antes de escribir
          </label>
        </div>
      </div>

      {/* Progreso y Botón de Acción Principal */}
      <div className="mt-5 pt-4 border-t border-app-grid/60 space-y-3">
        {/* Barra de Progreso */}
        {isFlashing && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-app-cyan">{progress.statusText}</span>
              <span className="text-app-text font-bold">{progress.percentage}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-app-bg overflow-hidden border border-app-grid">
              <div
                className="h-full bg-app-cyan transition-all duration-200"
                style={{ width: `${progress.percentage}%` }}
              />
            </div>
          </div>
        )}

        {/* Mensaje de Éxito */}
        {status === "done" && (
          <div className="p-3 rounded-lg bg-app-green/15 border border-app-green/40 text-app-green text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{progress.statusText || "¡Firmware grabado y ESP32 reiniciado con éxito!"}</span>
          </div>
        )}

        {/* Mensaje de Error */}
        {error && (
          <div className="p-3 rounded-lg bg-app-red/15 border border-app-red/40 text-app-red text-xs flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <button
          onClick={() => flashFiles(files)}
          disabled={!isConnected || files.length === 0 || isFlashing}
          className={`w-full py-2.5 px-4 rounded-xl font-medium text-xs flex items-center justify-center gap-2 transition shadow-md cursor-pointer ${
            !isConnected || files.length === 0 || isFlashing
              ? "bg-app-panel text-app-muted border border-app-grid cursor-not-allowed opacity-60"
              : "bg-app-cyan hover:bg-app-cyan/90 text-[#0B1727] font-semibold"
          }`}
        >
          <Flame className="w-4 h-4" />
          <span>
            {status === "writing"
              ? "Grabando Flash..."
              : status === "erasing"
              ? "Borrando Memoria..."
              : "Flashear ESP32 Ahora"}
          </span>
        </button>
      </div>
    </div>
  );
}
