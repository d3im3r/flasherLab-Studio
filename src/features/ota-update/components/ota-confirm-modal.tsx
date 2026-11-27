"use client";

import { useEffect, useRef } from "react";
import {
  Wifi,
  X,
  AlertTriangle,
  Globe,
  FileCode,
  ShieldCheck,
  CheckCircle2,
  HardDrive,
  Radio,
} from "lucide-react";
import { formatBytes } from "@/shared/lib/utils";
import { useLanguage } from "@/features/language";

interface OtaConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  ip: string;
  endpoint: string;
  file: File | null;
  useProxy: boolean;
}

export function OtaConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  ip,
  endpoint,
  file,
  useProxy,
}: OtaConfirmModalProps) {
  const { translate } = useLanguage();
  const dialogRef = useRef<HTMLDialogElement>(null);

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

  if (!isOpen || !file) return null;

  const cleanIp = ip.trim().replace(/^https?:\/\//, "").replace(/\/$/, "");
  const fullTargetUrl = `http://${cleanIp}${endpoint.startsWith("/") ? "" : "/"}${endpoint}`;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="ota-confirm-modal-title"
      className="fixed inset-0 z-50 m-auto max-h-[92vh] w-full max-w-xl border-0 bg-transparent p-4 text-app-text backdrop:bg-black/80 backdrop:backdrop-blur-sm"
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
            <div className="grid size-10 place-items-center rounded-xl border border-app-green/40 bg-app-green/15 text-app-green shadow-sm">
              <Wifi size={22} />
            </div>
            <div>
              <h2
                id="ota-confirm-modal-title"
                className="text-base font-bold text-app-text flex items-center gap-2"
              >
                {translate("Confirm Wireless OTA Update")}
              </h2>
              <p className="text-xs text-app-muted">
                {translate("Review network target and binary file before Wi-Fi transmission")}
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
          {/* Target URL Card */}
          <div className="p-4 rounded-xl border border-app-grid bg-app-panel space-y-2.5 font-mono text-xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-app-muted flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-app-green" />
              {translate("Target URL:")}
            </div>
            <div className="px-3 py-2 rounded-lg bg-app-bg border border-app-grid/70 text-app-green font-bold text-xs sm:text-sm break-all flex items-center justify-between gap-2">
              <span>{fullTargetUrl}</span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-app-green/15 border border-app-green/30 text-app-green font-normal shrink-0">
                HTTP POST
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] text-app-muted">
              <div>
                <span className="text-app-muted">{translate("Target Host IP:")} </span>
                <span className="text-app-text font-bold">{cleanIp}</span>
              </div>
              <div>
                <span className="text-app-muted">{translate("Anti-CORS Proxy:")} </span>
                <span className="text-app-primary font-semibold">
                  {useProxy
                    ? translate("Enabled (via internal proxy)")
                    : translate("Direct connection")}
                </span>
              </div>
            </div>
          </div>

          {/* Firmware Binary Info */}
          <div className="p-4 rounded-xl border border-app-grid bg-app-bg/80 space-y-2 font-mono text-xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-app-muted flex items-center gap-1.5">
              <FileCode className="w-3.5 h-3.5 text-app-cyan" />
              {translate("Firmware Binary:")}
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-lg bg-app-panel border border-app-grid gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <HardDrive className="w-4 h-4 text-app-cyan shrink-0" />
                <div className="min-w-0">
                  <div className="font-bold text-app-text truncate text-xs">
                    {file.name}
                  </div>
                  <div className="text-[11px] text-app-muted">
                    {formatBytes(file.size)}
                  </div>
                </div>
              </div>

              <span className="px-2.5 py-1 rounded-md bg-app-bg border border-app-grid text-app-cyan font-bold text-xs shrink-0">
                {formatBytes(file.size)}
              </span>
            </div>
          </div>

          {/* Safety & Reboot Notice */}
          <div className="p-3.5 rounded-xl border border-app-green/30 bg-app-green/10 flex items-start gap-3 text-xs">
            <Radio className="w-4 h-4 text-app-green shrink-0 mt-0.5" />
            <p className="text-app-text/90 font-mono text-[11px] leading-relaxed">
              {translate(
                "The binary will be transmitted via HTTP POST to the ESP32. Maintain stable Wi-Fi coverage and power supply. Upon completion, the ESP32 will automatically reboot into the new firmware."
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
            className="px-5 py-2.5 rounded-xl bg-app-green hover:bg-app-green/90 text-slate-950 font-bold font-mono text-xs flex items-center gap-2 shadow-lg shadow-app-green/20 transition cursor-pointer"
          >
            <Wifi className="w-4 h-4" />
            <span>{translate("Confirm & Start OTA Update")}</span>
          </button>
        </footer>
      </section>
    </dialog>
  );
}
