"use client";

import { useState } from "react";
import { Terminal, Trash2, Download, ArrowDown, Send } from "lucide-react";
import type { SerialLogMessage } from "../types";
import { useLanguage } from "@/features/language";

interface SerialConsoleProps {
  logs: SerialLogMessage[];
  onClear: () => void;
  onExport: () => void;
  autoScroll: boolean;
  onToggleAutoScroll: (enabled: boolean) => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
  onSendCommand?: (command: string) => void;
}

export function SerialConsole({
  logs,
  onClear,
  onExport,
  autoScroll,
  onToggleAutoScroll,
  containerRef,
  onSendCommand,
}: SerialConsoleProps) {
  const { translate } = useLanguage();
  const [inputCmd, setInputCmd] = useState("");

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputCmd.trim()) return;
    if (onSendCommand) {
      onSendCommand(inputCmd);
    }
    setInputCmd("");
  };

  return (
    <div className="rounded-xl border border-app-grid bg-app-panel p-5 shadow-xl flex flex-col h-[480px]">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-app-grid/60 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="h-7 w-7 rounded-lg bg-app-cyan/15 border border-app-cyan/30 flex items-center justify-center text-app-cyan">
            <Terminal className="w-4 h-4" />
          </div>
          <h2 className="text-sm font-semibold text-app-text font-mono">
            {translate("Web Serial Console & Logs")}
          </h2>
          <span className="text-[11px] text-app-muted font-mono">
            ({logs.length} {translate("lines")})
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <button
            onClick={() => onToggleAutoScroll(!autoScroll)}
            className={`px-2.5 py-1 rounded-md flex items-center gap-1.5 font-mono text-xs transition cursor-pointer ${
              autoScroll
                ? "bg-app-green/15 text-app-green border border-app-green/30 font-medium"
                : "bg-app-bg text-app-muted border border-app-grid"
            }`}
            title="Auto-scroll"
          >
            <ArrowDown className="w-3.5 h-3.5" />
            <span className="text-[11px]">{translate("Auto-scroll")}</span>
          </button>
          <button
            onClick={onExport}
            disabled={logs.length === 0}
            className="p-1.5 rounded-md bg-app-bg hover:bg-app-bg/80 text-app-muted hover:text-app-text border border-app-grid disabled:opacity-40 transition cursor-pointer"
            title={translate("Download logs")}
          >
            <Download className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onClear}
            disabled={logs.length === 0}
            className="p-1.5 rounded-md bg-app-bg hover:bg-app-bg/80 text-app-muted hover:text-app-red border border-app-grid disabled:opacity-40 transition cursor-pointer"
            title={translate("Clear console")}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Ventana de Logs */}
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto font-mono text-[11px] leading-5 py-3 space-y-1 select-text bg-app-bg rounded-lg px-3 my-3 border border-app-grid/40"
      >
        {logs.length === 0 ? (
          <div className="h-full flex items-center justify-center text-app-muted/60 text-xs">
            {translate("Waiting for connection, bootloader or serial monitor messages...")}
          </div>
        ) : (
          logs.map((log) => {
            const isError = log.type === "error" || log.text.includes("[Error]") || log.text.includes("Failed");
            const isSystem = log.type === "system" || log.text.startsWith("[WebSerial]") || log.text.startsWith("[ESP-ROM]");
            const isStdin = log.type === "stdin";

            return (
              <div key={log.id} className="flex items-start gap-2.5 px-1 hover:bg-app-panel/60 rounded py-0.5">
                <span className="text-app-grid shrink-0 select-none font-medium">{log.timestamp}</span>
                <span
                  className={`break-all ${
                    isError
                      ? "text-app-red font-semibold"
                      : isStdin
                      ? "text-app-cyan font-semibold"
                      : isSystem
                      ? "text-app-orange"
                      : "text-app-text"
                  }`}
                >
                  {log.text}
                </span>
              </div>
            );
          })
        )}
      </div>

      {/* Input de comandos serie */}
      <form onSubmit={handleSend} className="pt-2 flex gap-2 shrink-0">
        <input
          type="text"
          value={inputCmd}
          onChange={(e) => setInputCmd(e.target.value)}
          placeholder={translate("Send command or serial message (e.g. status, help, ping)...")}
          className="flex-1 bg-app-bg border border-app-grid rounded-lg px-3.5 py-2 text-app-text text-xs font-mono focus:border-app-cyan focus:outline-none placeholder:text-app-muted/50"
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-app-cyan hover:bg-app-cyan/90 text-[#FFFFFF] text-xs font-bold flex items-center gap-1.5 transition shadow-[0_0_15px_rgba(8,145,178,0.25)] cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{translate("Send")}</span>
        </button>
      </form>
    </div>
  );
}
