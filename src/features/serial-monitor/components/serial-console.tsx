"use client";

import { useState } from "react";
import { Terminal, Trash2, Download, ArrowDown, Send, Pause, Play } from "lucide-react";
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
  baudRate?: number;
  onBaudRateChange?: (baudRate: number) => void;
  isPaused?: boolean;
  onTogglePause?: () => void;
  isConnected?: boolean;
}

const SERIAL_BAUDRATES = [
  { value: 9600, label: "9600 baud" },
  { value: 19200, label: "19200 baud" },
  { value: 38400, label: "38400 baud" },
  { value: 57600, label: "57600 baud" },
  { value: 74880, label: "74880 baud (ROM)" },
  { value: 115200, label: "115200 baud (Default)" },
  { value: 230400, label: "230400 baud" },
  { value: 460800, label: "460800 baud" },
  { value: 921600, label: "921600 baud" },
];

export function SerialConsole({
  logs,
  onClear,
  onExport,
  autoScroll,
  onToggleAutoScroll,
  containerRef,
  onSendCommand,
  baudRate = 115200,
  onBaudRateChange,
  isPaused = false,
  onTogglePause,
  isConnected = false,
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
          {isPaused && (
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-app-orange/20 text-app-orange border border-app-orange/40 animate-pulse">
              {translate("Paused")}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Selector de Velocidad en Baudios */}
          <div className="flex items-center gap-1.5 bg-app-bg px-2.5 py-1 rounded-md border border-app-grid">
            <span className="text-[11px] text-app-muted font-mono">
              {translate("Baud:")}
            </span>
            <select
              id="terminal-baudrate-select"
              value={baudRate}
              onChange={(e) => onBaudRateChange?.(Number(e.target.value))}
              className="bg-transparent text-app-cyan font-mono text-xs font-semibold focus:outline-none cursor-pointer pr-1"
              title={translate("Serial Baudrate")}
            >
              {SERIAL_BAUDRATES.map((rate) => (
                <option key={rate.value} value={rate.value} className="bg-app-panel text-app-text">
                  {rate.label}
                </option>
              ))}
            </select>
          </div>

          {/* Botón Pausar / Detener recepción de stream */}
          <button
            type="button"
            onClick={onTogglePause}
            className={`px-2.5 py-1 rounded-md flex items-center gap-1.5 font-mono text-xs transition cursor-pointer ${
              isPaused
                ? "bg-app-orange/20 text-app-orange border border-app-orange/40 font-bold"
                : "bg-app-bg text-app-muted hover:text-app-text border border-app-grid"
            }`}
            title={isPaused ? translate("Resume stream") : translate("Pause stream")}
          >
            {isPaused ? <Play className="w-3.5 h-3.5 fill-current" /> : <Pause className="w-3.5 h-3.5" />}
            <span className="text-[11px] font-medium">
              {isPaused ? translate("Resume") : translate("Pause")}
            </span>
          </button>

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
        className="flex-1 overflow-y-auto font-mono text-[11px] leading-5 py-3 space-y-1 select-text bg-app-bg rounded-lg px-3 my-3 border border-app-grid/40 relative"
      >
        {isPaused && (
          <div className="sticky top-0 z-10 flex items-center justify-between px-3 py-1.5 rounded-md bg-app-orange/15 border border-app-orange/30 text-app-orange text-xs font-mono mb-2 shadow-sm backdrop-blur">
            <div className="flex items-center gap-2">
              <Pause className="w-3.5 h-3.5 shrink-0" />
              <span>{translate("Serial reception paused. Click resume to restore live output.")}</span>
            </div>
            <button
              onClick={onTogglePause}
              className="underline hover:opacity-80 font-bold ml-2 cursor-pointer text-[11px]"
            >
              {translate("Resume")}
            </button>
          </div>
        )}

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
