"use client";

import { useState } from "react";
import {
  Upload,
  Flame,
  Trash2,
  FileCheck,
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  Layers,
  Cpu,
  ShieldCheck,
  HardDrive,
  Check,
} from "lucide-react";
import type { FlashFileEntry } from "../types";
import type { WebSerialPort } from "@/features/connection/types";
import { useFlasher } from "../hooks/use-flasher";
import { formatBytes, toHex } from "@/shared/lib/utils";
import { useLanguage } from "@/features/language";
import { FlashConfirmModal } from "./flash-confirm-modal";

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
  const { translate } = useLanguage();
  const {
    status,
    progress,
    error,
    eraseAll,
    setEraseAll,
    autoReset,
    setAutoReset,
    flashFiles,
    resetStatus,
  } = useFlasher({
    getPort,
    prepareForFlashing,
    resumeAfterFlashing,
    baudRate,
    onLog,
  });

  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  // Por defecto el modo Merged (0x0000)
  const [inputAddress, setInputAddress] = useState<string>("0x0000");

  const isFlashing =
    status === "writing" || status === "erasing" || status === "verifying";

  const totalBytes = files.reduce((acc, f) => acc + f.size, 0);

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
      onLog(
        `[Archivo Cargado] ${file.name} (${formatBytes(file.size)}) listo en offset ${toHex(parsedAddr)}`,
        "system"
      );
      resetStatus();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      onLog(`[Error Carga] No se pudo leer el archivo: ${msg}`, "error");
    } finally {
      e.target.value = "";
    }
  };

  return (
    <div className="rounded-2xl border border-app-grid bg-app-panel p-4 sm:p-6 lg:p-7 shadow-xl backdrop-blur flex flex-col space-y-6 w-full">
      {/* Barra Superior de Estado y Título */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-app-grid/60">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-app-orange/15 border border-app-orange/30 flex items-center justify-center text-app-orange shrink-0 shadow-sm">
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm sm:text-base font-bold text-app-text">
                {translate("2. Web Serial USB Flasher")}
              </span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-app-cyan/15 text-app-cyan border border-app-cyan/30 font-semibold">
                esptool-js
              </span>
            </div>
            <p className="text-xs text-app-muted">
              {translate("Direct binary flashing to SPI Flash memory with checksum verification")}
            </p>
          </div>
        </div>

        {/* Badges de Estado y Archivos */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono bg-app-bg text-app-muted border border-app-grid">
            <Layers className="w-3.5 h-3.5 text-app-cyan" />
            {files.length === 1 ? translate("1 file ready") : `${files.length} ${translate("files ready")}`}
          </span>

          {status === "done" && (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-mono bg-app-green/15 text-app-green border border-app-green/40 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" /> {translate("Flashing Successful")}
            </span>
          )}
        </div>
      </div>

      {/* Alerta de Error de Flasheo */}
      {error && (
        <div className="p-3.5 rounded-xl bg-app-red/15 border border-app-red/40 text-app-red text-xs shadow-md animate-fadeIn flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-app-red" />
          <div className="space-y-0.5">
            <span className="font-bold text-xs block text-app-red">{translate("Error during flashing")}</span>
            <span className="text-[11px] text-app-text/90 leading-relaxed block">{error}</span>
          </div>
        </div>
      )}

      {/* Estructura Showcase 12 Columnas (Exacta a Tarjeta 4) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Columna Izquierda: Carga de Archivos, Offsets y Parámetros (7 Cols) */}
        <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            {/* Zona de Subida y Selector de Offset */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-app-text mb-1.5">
                  {translate("Upload Custom Firmware (.bin):")}
                </label>
                <label className="flex items-center justify-between gap-2 w-full py-2.5 px-3.5 rounded-xl bg-app-bg border border-dashed border-app-grid hover:border-app-cyan cursor-pointer text-xs text-app-text transition shadow-sm">
                  <span className="text-app-muted truncate">
                    {translate("Select .bin file...")}
                  </span>
                  <Upload className="w-4 h-4 text-app-cyan shrink-0" />
                  <input
                    type="file"
                    accept=".bin"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold text-app-text mb-1.5">
                  {translate("Write Offset:")}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={inputAddress}
                    onChange={(e) => setInputAddress(e.target.value)}
                    placeholder="0x0000"
                    className="w-full bg-app-bg border border-app-grid rounded-xl px-3 py-2.5 text-app-text text-xs font-mono focus:border-app-cyan focus:outline-none transition shadow-sm"
                  />
                  <span className="absolute right-2.5 top-2.5 text-[10px] font-mono text-app-cyan font-semibold">
                    HEX
                  </span>
                </div>
              </div>
            </div>

            {/* Lista de Archivos Cargados para Flashear */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-app-text uppercase tracking-wider font-mono">
                  {translate("Binaries in Flash Queue")}
                </span>
                <span className="text-[11px] font-mono text-app-muted">
                  Total: {formatBytes(totalBytes)}
                </span>
              </div>

              {files.length === 0 ? (
                <div className="p-4 rounded-xl bg-app-bg/70 border border-dashed border-app-grid text-xs text-app-muted text-center space-y-1.5">
                  <FileCheck className="w-5 h-5 text-app-muted mx-auto opacity-50" />
                  <p>{translate("No files selected to flash.")}</p>
                  <p className="text-[11px] text-app-cyan font-mono">
                    {translate("You can load a firmware from the Zero-Install Catalog or upload a local file.")}
                  </p>
                </div>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {files.map((file) => (
                    <div
                      key={file.id}
                      className="p-3 rounded-xl bg-app-bg border border-app-grid/80 flex items-center justify-between gap-3 text-xs font-mono transition hover:border-app-grid"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="h-7 w-7 rounded-lg bg-app-cyan/15 border border-app-cyan/30 flex items-center justify-center text-app-cyan shrink-0">
                          <Flame className="w-3.5 h-3.5" />
                        </div>
                        <div className="truncate">
                          <span className="text-app-text font-bold block truncate">
                            {file.name}
                          </span>
                          <span className="text-[10px] text-app-muted">
                            {formatBytes(file.size)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="px-2 py-0.5 rounded bg-app-panel border border-app-grid text-app-cyan font-bold text-[11px]">
                          {toHex(file.address)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onRemoveFile(file.id)}
                          disabled={isFlashing}
                          className="p-1 rounded-lg text-app-muted hover:text-app-red hover:bg-app-red/10 transition cursor-pointer disabled:opacity-40"
                          title={translate("Remove from list")}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Opciones de Flasheo: Auto-Reset y Borrado Previo */}
            <div className="pt-2 space-y-2">
              <label className="flex items-center gap-2.5 cursor-pointer text-xs text-app-muted hover:text-app-text select-none">
                <input
                  type="checkbox"
                  checked={autoReset}
                  onChange={(e) => setAutoReset(e.target.checked)}
                  disabled={isFlashing}
                  className="rounded border-app-grid text-app-cyan focus:ring-0 bg-app-bg cursor-pointer"
                />
                <span className="font-medium text-app-text">
                  {translate("Automatic Hardware Reset after flashing (RTS/DTR pulse)")}
                </span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer text-xs text-app-muted hover:text-app-text select-none">
                <input
                  type="checkbox"
                  checked={eraseAll}
                  onChange={(e) => setEraseAll(e.target.checked)}
                  disabled={isFlashing}
                  className="rounded border-app-grid text-app-cyan focus:ring-0 bg-app-bg cursor-pointer"
                />
                <span>
                  {translate("Erase all Flash memory before writing (Erase All recommended for unified image)")}
                </span>
              </label>
            </div>
          </div>

          {/* Tips de Flasheo */}
          <div className="text-[11px] text-app-muted font-mono flex items-center gap-2 pt-2 border-t border-app-grid/50">
            <Sparkles className="w-3.5 h-3.5 text-app-primary shrink-0" />
            <span>
              {translate("Merged (0x0000) mode contains Bootloader + Partitions + App in a single image for 100% reliable flashing.")}
            </span>
          </div>
        </div>

        {/* Columna Derecha: Panel de Grabación & Progreso (5 Cols) */}
        <div className="lg:col-span-5 flex flex-col justify-between bg-app-panel rounded-2xl border border-app-grid p-4 sm:p-5 space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-app-grid/50">
              <span className="text-xs font-bold uppercase tracking-wider text-app-text font-mono flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-app-green" />
                {translate("Flashing Panel")}
              </span>
              <span className="text-[11px] font-mono text-app-orange font-bold">
                Offset 0x0000
              </span>
            </div>

            {/* Resumen Técnico */}
            <div className="space-y-2 text-xs font-mono bg-app-bg/80 p-3.5 rounded-xl border border-app-grid/70 text-app-muted">
              <div className="flex justify-between items-center">
                <span>{translate("USB Port:")}</span>
                <span
                  className={`font-bold ${
                    isConnected ? "text-app-green" : "text-app-red"
                  }`}
                >
                  {isConnected ? translate("Connected & Ready") : translate("Not Connected")}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span>{translate("Queued Files:")}</span>
                <span className="text-app-text font-bold">{files.length}</span>
              </div>
              <div className="flex justify-between items-center">
                <span>{translate("Total Size:")}</span>
                <span className="text-app-cyan font-bold">{formatBytes(totalBytes)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span>{translate("Auto-Reset:")}</span>
                <span className="text-app-cyan font-semibold">
                  {autoReset
                    ? translate("Enabled (Auto-boot)")
                    : translate("Disabled (Stay in bootloader)")}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span>{translate("Pre-erase:")}</span>
                <span className="text-app-primary font-semibold">
                  {eraseAll ? translate("Enabled (Clean Flash)") : translate("Disabled")}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span>{translate("Write Baudrate:")}</span>
                <span className="text-app-text">{baudRate} baud</span>
              </div>
            </div>

            {/* Barra de Progreso en Vivo */}
            {isFlashing && (
              <div className="space-y-2 p-3.5 rounded-xl bg-app-bg border border-app-cyan/40 animate-fadeIn">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-app-cyan font-semibold">
                    {status === "erasing"
                      ? translate("Erasing Flash sectors...")
                      : status === "writing"
                      ? translate("Writing Flash memory...")
                      : translate("Verifying checksums...")}
                  </span>
                  <span className="font-bold text-app-cyan text-sm">{progress.percentage}%</span>
                </div>
                <div className="w-full bg-app-panel rounded-full h-3 overflow-hidden border border-app-grid">
                  <div
                    className="bg-gradient-to-r from-app-cyan to-app-green h-3 rounded-full transition-all duration-150"
                    style={{ width: `${progress.percentage}%` }}
                  />
                </div>
              </div>
            )}

            {/* Aviso de Éxito con botón de Reset */}
            {status === "done" && (
              <div className="p-3 rounded-xl bg-app-green/15 border border-app-green/40 text-xs text-app-green space-y-1.5 animate-fadeIn font-mono">
                <div className="flex items-center gap-2 font-bold">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{translate("Firmware flashed successfully!")}</span>
                </div>
                <p className="text-[11px] text-app-text/90">
                  {translate("The ESP32 now has the new code in memory.")}
                </p>
              </div>
            )}
          </div>

          {/* Botones de Acción Prominentes */}
          <div className="space-y-2 pt-2">
            <button
              type="button"
              onClick={() => setIsConfirmOpen(true)}
              disabled={files.length === 0 || isFlashing}
              className={`w-full py-3 px-4 rounded-xl font-bold text-xs flex flex-col items-center justify-center gap-1 transition cursor-pointer shadow-md disabled:opacity-40 disabled:cursor-not-allowed ${
                files.length === 0 || isFlashing
                  ? "bg-app-bg border-2 border-app-grid text-app-muted cursor-not-allowed"
                  : "bg-app-orange hover:bg-app-orange/90 text-slate-950 font-bold"
              }`}
            >
              <div className="flex items-center gap-2 text-sm">
                <Flame className="w-4 h-4" />
                <span>
                  {status === "writing"
                    ? `${translate("Flashing Firmware")} (${progress.percentage}%)...`
                    : status === "erasing"
                    ? translate("Erasing Flash memory...")
                    : translate("🔥 Start Web Serial Flashing")}
                </span>
              </div>
              <span
                className={`text-[10px] font-normal font-mono ${
                  files.length === 0 || isFlashing
                    ? "text-app-muted"
                    : "text-slate-900"
                }`}
              >
                {files.length === 0
                  ? translate("Load a firmware file to enable")
                  : !isConnected
                  ? translate("Review flash parameters & connect ESP32")
                  : translate("Flashes the firmware into Flash memory via USB cable")}
              </span>
            </button>

            {onHardwareReset && isConnected && (
              <button
                type="button"
                onClick={onHardwareReset}
                disabled={isFlashing}
                className="w-full py-2 px-3 rounded-xl bg-app-bg hover:bg-app-panel border border-app-grid text-app-muted hover:text-app-text font-mono text-xs flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-40"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{translate("Restart ESP32 (Hardware Reset)")}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Pie de Tarjeta */}
      <div className="pt-3 border-t border-app-grid/60 flex items-center justify-between text-xs text-app-muted font-mono">
        <span>{translate("esptool-js WebAssembly Engine · SPI Flash Memory Writing")}</span>
        <span className="text-app-orange font-semibold">{translate("100% Plug & Play")}</span>
      </div>

      {/* Modal de Confirmación Previo al Flasheo */}
      <FlashConfirmModal
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={() => {
          setIsConfirmOpen(false);
          flashFiles(files);
        }}
        files={files}
        baudRate={baudRate}
        isConnected={isConnected}
        eraseAll={eraseAll}
        onToggleEraseAll={setEraseAll}
        autoReset={autoReset}
        onToggleAutoReset={setAutoReset}
      />
    </div>
  );
}
