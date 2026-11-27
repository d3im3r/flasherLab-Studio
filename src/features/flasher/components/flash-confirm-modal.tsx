"use client";

import { useEffect, useRef } from "react";
import {
  Flame,
  X,
  AlertTriangle,
  Cpu,
  FileCode,
  CheckCircle2,
  HardDrive,
  RotateCcw,
  Eraser,
  Layers,
} from "lucide-react";
import type { FlashFileEntry } from "../types";
import { formatBytes, toHex } from "@/shared/lib/utils";
import { useLanguage } from "@/features/language";

interface FlashConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  files: FlashFileEntry[];
  baudRate: number;
  isConnected: boolean;
  eraseAll: boolean;
  onToggleEraseAll: (val: boolean) => void;
  autoReset: boolean;
  onToggleAutoReset: (val: boolean) => void;
}

export function FlashConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  files,
  baudRate,
  isConnected,
  eraseAll,
  onToggleEraseAll,
  autoReset,
  onToggleAutoReset,
}: FlashConfirmModalProps) {
  const { translate } = useLanguage();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const totalBytes = files.reduce((acc, f) => acc + f.size, 0);

  useEffect(() => {
    const el = dialogRef.current;
    if (!isOpen) {
      if (el?.open) el.close();
      return;
    }
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (el && !el.open) {
      el.showModal();
    }
    return () => {
      document.body.style.overflow = overflow;
      if (el?.open) el.close();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="flash-confirm-modal-title"
      className="fixed inset-0 z-50 m-auto max-h-[92vh] w-full max-w-2xl border-0 bg-transparent p-4 text-app-text backdrop:bg-black/80 backdrop:backdrop-blur-sm"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section className="flex max-h-[86vh] w-full flex-col overflow-hidden rounded-2xl border border-app-grid bg-app-card shadow-2xl animate-fadeIn">
        {/* Header */}
        <header className="flex shrink-0 items-center justify-between border-b border-app-grid px-6 py-4 bg-app-panel">
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-xl border border-app-orange/40 bg-app-orange/15 text-app-orange shadow-sm">
              <Flame size={22} />
            </div>
            <div>
              <h2
                id="flash-confirm-modal-title"
                className="text-base font-bold text-app-text flex items-center gap-2"
              >
                {translate("Confirm USB Flash Operation")}
              </h2>
              <p className="text-xs text-app-muted">
                {translate("Review parameters and files before writing to flash memory")}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={translate("Cancel")}
            className="size-8 rounded-lg border border-app-grid bg-app-panel hover:bg-app-bg flex items-center justify-center text-app-muted hover:text-app-text transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </header>

        {/* Modal Body */}
        <div className="overflow-y-auto p-5 sm:p-6 space-y-5 bg-app-card text-app-text scrollbar-thin">
          {/* Target & Hardware Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl border border-app-grid bg-app-panel space-y-1">
              <span className="text-[11px] font-mono uppercase tracking-wider text-app-muted flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-app-cyan" />
                {translate("Target Port / Link:")}
              </span>
              <div className="flex items-center gap-2">
                <span
                  className={`inline-block size-2 rounded-full ${
                    isConnected ? "bg-app-green animate-pulse" : "bg-app-red"
                  }`}
                />
                <span className="text-xs font-bold text-app-text font-mono">
                  {isConnected ? translate("Connected & Ready") : translate("Not Connected")}
                </span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-app-grid bg-app-panel space-y-1">
              <span className="text-[11px] font-mono uppercase tracking-wider text-app-muted flex items-center gap-1.5">
                <HardDrive className="w-3.5 h-3.5 text-app-orange" />
                {translate("Write Baudrate:")}
              </span>
              <div className="text-xs font-bold text-app-text font-mono">
                {baudRate} baud · High Speed
              </div>
            </div>
          </div>

          {/* Flash Binaries Queue Table */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="font-bold uppercase tracking-wider text-app-text flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-app-cyan" />
                {translate("Binary Files to Flash")}
              </span>
              <span className="text-app-cyan font-semibold">
                {files.length} {files.length === 1 ? translate("1 file ready") : translate("files ready")} · {formatBytes(totalBytes)}
              </span>
            </div>

            <div className="rounded-xl border border-app-grid bg-app-bg/80 overflow-hidden divide-y divide-app-grid/50 font-mono text-xs">
              {files.map((file, idx) => (
                <div
                  key={file.id}
                  className="flex items-center justify-between p-3 hover:bg-app-panel/50 transition gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="size-6 rounded-md bg-app-panel border border-app-grid flex items-center justify-center text-[10px] text-app-muted font-bold shrink-0">
                      {idx + 1}
                    </span>
                    <FileCode className="w-4 h-4 text-app-cyan shrink-0" />
                    <div className="min-w-0">
                      <div className="font-bold text-app-text truncate text-xs">
                        {file.name}
                      </div>
                      <div className="text-[11px] text-app-muted">
                        {formatBytes(file.size)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] text-app-muted hidden sm:inline">
                      {translate("Address Offset")}:
                    </span>
                    <span className="px-2.5 py-1 rounded-md bg-app-panel border border-app-grid text-app-cyan font-bold text-xs">
                      {toHex(file.address)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Pre-flash Options (Interactive Toggles) */}
          <div className="p-4 rounded-xl border border-app-grid bg-app-panel space-y-3 font-mono text-xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-app-muted">
              {translate("Flash Execution Options") || "Flash Execution Options"}
            </div>

            {/* Auto-Reset Checkbox */}
            <label className="flex items-start gap-3 cursor-pointer select-none group">
              <input
                type="checkbox"
                checked={autoReset}
                onChange={(e) => onToggleAutoReset(e.target.checked)}
                className="mt-0.5 rounded border-app-grid text-app-cyan focus:ring-0 bg-app-bg cursor-pointer size-4"
              />
              <div className="space-y-0.5">
                <div className="font-bold text-app-text group-hover:text-app-cyan transition flex items-center gap-1.5">
                  <RotateCcw className="w-3.5 h-3.5 text-app-cyan" />
                  <span>{translate("Automatic Hardware Reset (RTS/DTR Pulse)")}</span>
                </div>
                <p className="text-[11px] text-app-muted font-sans">
                  {translate(
                    "Pulses EN pin after flash completion to boot the firmware immediately."
                  )}
                </p>
              </div>
            </label>

            {/* Erase All Checkbox */}
            <label className="flex items-start gap-3 cursor-pointer select-none group pt-2 border-t border-app-grid/40">
              <input
                type="checkbox"
                checked={eraseAll}
                onChange={(e) => onToggleEraseAll(e.target.checked)}
                className="mt-0.5 rounded border-app-grid text-app-orange focus:ring-0 bg-app-bg cursor-pointer size-4"
              />
              <div className="space-y-0.5">
                <div className="font-bold text-app-text group-hover:text-app-orange transition flex items-center gap-1.5">
                  <Eraser className="w-3.5 h-3.5 text-app-orange" />
                  <span>{translate("Erase All Flash Sectors Prior to Writing")}</span>
                </div>
                <p className="text-[11px] text-app-muted font-sans">
                  {translate(
                    "Wipes entire flash memory before writing. Recommended for Merged (0x0000) images."
                  )}
                </p>
              </div>
            </label>
          </div>

          {/* Safety Warning */}
          <div className="p-3.5 rounded-xl border border-app-orange/30 bg-app-orange/10 flex items-start gap-3 text-xs">
            <AlertTriangle className="w-4 h-4 text-app-orange shrink-0 mt-0.5" />
            <p className="text-app-text/90 font-mono text-[11px] leading-relaxed">
              {translate(
                "Warning! This operation writes directly to the ESP32 SPI Flash memory at the specified address offsets. Do not unplug the USB cable during the flashing process."
              )}
            </p>
          </div>
        </div>

        {/* Footer Actions */}
        <footer className="flex shrink-0 items-center justify-between border-t border-app-grid px-6 py-4 bg-app-panel gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-app-grid bg-app-card hover:bg-app-bg text-app-muted hover:text-app-text font-mono text-xs transition cursor-pointer"
          >
            {translate("Cancel")}
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={!isConnected}
            title={!isConnected ? translate("Connect the ESP32 in Card 1 first") : ""}
            className={`px-5 py-2.5 rounded-xl font-bold font-mono text-xs flex items-center gap-2 shadow-lg transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              isConnected
                ? "bg-app-orange hover:bg-app-orange/90 text-slate-950 shadow-app-orange/20"
                : "bg-app-bg border-2 border-app-grid text-app-muted"
            }`}
          >
            <Flame className="w-4 h-4" />
            <span>
              {!isConnected
                ? translate("Connect ESP32 in Card 1")
                : translate("Confirm & Start Flashing")}
            </span>
          </button>
        </footer>
      </section>
    </dialog>
  );
}
