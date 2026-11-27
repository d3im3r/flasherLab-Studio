"use client";

import {
  Usb,
  Unplug,
  AlertCircle,
  Cpu,
  Wifi,
  Hash,
  RotateCcw,
  X,
  Radio,
  CheckCircle2,
  HardDrive,
  Activity,
  Layers,
  HelpCircle,
} from "lucide-react";
import type { EspDeviceInfo, ConnectionState } from "../types";
import { StatusBadge } from "@/shared/components/status-badge";
import { useLanguage } from "@/features/language";

interface DeviceConnectCardProps {
  state: ConnectionState;
  deviceInfo: EspDeviceInfo | null;
  baudRate: number;
  onBaudRateChange: (baud: number) => void;
  onConnect: () => void;
  onDisconnect: () => void;
  onHardwareReset?: () => void;
  error: string | null;
  onClearError?: () => void;
}

const COMMON_BAUDRATES = [
  { rate: 9600, label: "9600 baud", descKey: "Standard low speed & sensors" },
  { rate: 115200, label: "115200 baud", descKey: "Standard & safe speed" },
  { rate: 230400, label: "230400 baud", descKey: "Stable intermediate" },
  { rate: 460800, label: "460800 baud", descKey: "Recommended by esptool" },
  { rate: 921600, label: "921600 baud", descKey: "Ultra-fast writing" },
];

export function DeviceConnectCard({
  state,
  deviceInfo,
  baudRate,
  onBaudRateChange,
  onConnect,
  onDisconnect,
  onHardwareReset,
  error,
  onClearError,
}: DeviceConnectCardProps) {
  const { translate } = useLanguage();
  const isConnected = state === "connected";
  const isConnecting = state === "connecting";

  return (
    <div className="rounded-2xl border border-app-grid bg-app-panel p-4 sm:p-6 lg:p-7 shadow-xl backdrop-blur flex flex-col space-y-6 w-full">
      {/* Barra Superior de Estado y Título */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-app-grid/60">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-app-cyan/15 border border-app-cyan/30 flex items-center justify-center text-app-cyan shrink-0 shadow-sm">
            <Usb className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm sm:text-base font-bold text-app-text">
                {translate("1. Web Serial USB Connection")}
              </span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-app-cyan/15 text-app-cyan border border-app-cyan/30 font-semibold">
                Web Serial API
              </span>
            </div>
            <p className="text-xs text-app-muted">
              {translate("Direct USB link to the ESP32 ROM bootloader from your browser")}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <StatusBadge
            status={
              state === "connecting"
                ? "connecting"
                : isConnected
                ? "connected"
                : state === "error"
                ? "error"
                : "idle"
            }
          />
        </div>
      </div>

      {/* Alerta de Error / Selección de Tarjeta */}
      {error && (
        <div className="p-3.5 rounded-xl bg-app-red/15 border border-app-red/40 text-app-red text-xs shadow-md animate-fadeIn flex items-start justify-between gap-2.5">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-app-red" />
            <div className="space-y-0.5">
              <span className="font-bold text-xs block text-app-red">
                {translate("Board Selection Notice")}
              </span>
              <span className="text-[11px] text-app-text/90 leading-relaxed block">
                {translate(error)}
              </span>
            </div>
          </div>
          {onClearError && (
            <button
              type="button"
              onClick={onClearError}
              className="p-1 rounded-md hover:bg-app-red/20 text-app-red/80 hover:text-app-red transition cursor-pointer shrink-0"
              title={translate("Close notice")}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Estructura Showcase 12 Columnas (Igual a Tarjeta 4) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Columna Izquierda: Parámetros, Opciones y Guía Técnica (7 Cols) */}
        <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            {/* Selector de Velocidad Baudrate */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="baudrate-select"
                  className="text-xs sm:text-sm font-semibold text-app-text flex items-center gap-2"
                >
                  <Activity className="w-4 h-4 text-app-cyan" />
                  {translate("Flashing Speed (Serial Baudrate):")}
                </label>
                <span className="text-xs font-mono text-app-cyan bg-app-bg px-2.5 py-0.5 rounded-md border border-app-grid">
                  {baudRate} baud
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {COMMON_BAUDRATES.map((b) => (
                  <button
                    key={b.rate}
                    type="button"
                    disabled={isConnected || isConnecting}
                    onClick={() => onBaudRateChange(b.rate)}
                    className={`p-2.5 rounded-xl border text-left transition cursor-pointer select-none disabled:opacity-50 disabled:cursor-not-allowed ${
                      baudRate === b.rate
                        ? "bg-app-panel text-app-text border-2 border-app-cyan shadow-sm font-semibold"
                        : "bg-app-bg/70 border-app-grid/70 text-app-muted hover:text-app-text hover:bg-app-bg"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-bold text-app-text">
                        {b.label}
                      </span>
                      {baudRate === b.rate && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-app-cyan" />
                      )}
                    </div>
                    <span className="text-[10px] text-app-muted block truncate mt-0.5 font-normal">
                      {translate(b.descKey)}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Chips de Compatibilidad & Hardware Soportado */}
            <div className="p-3.5 rounded-xl bg-app-bg/80 border border-app-grid text-xs space-y-2.5">
              <span className="text-xs font-bold text-app-text uppercase tracking-wider block font-mono">
                {translate("Supported Microcontrollers")}
              </span>
              <div className="flex flex-wrap gap-2 text-xs font-mono">
                <span className="px-2.5 py-1 rounded-lg bg-app-panel border border-app-grid text-app-text">
                  ESP32 (WROOM / WROVER)
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-app-panel border border-app-grid text-app-cyan">
                  ESP32-S3 (Dual-Core / USB-OTG)
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-app-panel border border-app-grid text-app-orange">
                  ESP32-C3 / C6 (RISC-V)
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-app-panel border border-app-grid text-app-green">
                  ESP32-CAM (OV2640)
                </span>
              </div>
              <p className="text-[11px] text-app-muted leading-relaxed">
                {translate("Compatible with standard USB-UART bridge chips (CP2102, CH340, FT232, CH9102) and native USB-CDC on ESP32-S3 and ESP32-C3 chips.")}
              </p>
            </div>
          </div>

          {/* Información de ayuda para conexión */}
          <div className="text-[11px] text-app-muted font-mono flex items-center gap-2 pt-2 border-t border-app-grid/50">
            <HelpCircle className="w-3.5 h-3.5 text-app-cyan shrink-0" />
            <span>
              {translate("If your board does not enter bootloader mode automatically, hold the BOOT button while connecting.")}
            </span>
          </div>
        </div>

        {/* Columna Derecha: Panel de Enlace y Acciones Directas (5 Cols) */}
        <div className="lg:col-span-5 flex flex-col justify-between bg-app-panel rounded-2xl border border-app-grid p-4 sm:p-5 space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-app-grid/50">
              <span className="text-xs font-bold uppercase tracking-wider text-app-text font-mono flex items-center gap-2">
                <Activity className="w-4 h-4 text-app-cyan" />
                {translate("Device Status")}
              </span>
              <span className="text-[11px] font-mono text-app-cyan font-bold">
                {isConnected ? translate("Connected") : translate("Standby")}
              </span>
            </div>

            {/* Ficha Técnica de Hardware Detectado */}
            {isConnected && deviceInfo ? (
              <div className="space-y-2 text-xs font-mono bg-app-bg/80 p-3.5 rounded-xl border border-app-grid/70 text-app-muted">
                <div className="flex justify-between items-center">
                  <span className="flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5 text-app-green" /> {translate("Chip Model:")}
                  </span>
                  <span className="text-app-green font-bold">{deviceInfo.chipName}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="flex items-center gap-1.5">
                    <Hash className="w-3.5 h-3.5 text-app-cyan" /> {translate("MAC Address:")}
                  </span>
                  <span className="text-app-text font-semibold">{deviceInfo.macAddress}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="flex items-center gap-1.5">
                    <HardDrive className="w-3.5 h-3.5 text-app-orange" /> {translate("Flash Memory:")}
                  </span>
                  <span className="text-app-orange font-semibold">{deviceInfo.flashSize}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="flex items-center gap-1.5">
                    <Radio className="w-3.5 h-3.5 text-app-primary" /> {translate("Crystal Freq:")}
                  </span>
                  <span className="text-app-text">{deviceInfo.crystalFreq}</span>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-app-bg/70 border border-dashed border-app-grid text-xs text-app-muted text-center space-y-2">
                <Usb className="w-6 h-6 text-app-muted mx-auto opacity-60" />
                <p className="leading-relaxed">
                  {translate("Connect your ESP32 board via USB cable and click the button below to select the COM or ttyUSB port.")}
                </p>
              </div>
            )}
          </div>

          {/* Botones de Acción Prominentes */}
          <div className="space-y-2.5 pt-2">
            {!isConnected ? (
              <button
                type="button"
                onClick={onConnect}
                disabled={isConnecting}
                className="w-full py-3 px-4 rounded-xl bg-app-cyan hover:bg-app-cyan/90 text-slate-950 font-bold text-xs flex flex-col items-center justify-center gap-1 transition cursor-pointer shadow-md disabled:opacity-50"
              >
                <div className="flex items-center gap-2 text-sm">
                  <Usb className="w-4 h-4" />
                  <span>
                    {isConnecting ? translate("Synchronizing with ESP32...") : translate("🔌 Connect ESP32 (Web Serial)")}
                  </span>
                </div>
                <span className="text-[10px] font-normal font-mono opacity-80">
                  {translate("Opens native browser dialog to pair the port")}
                </span>
              </button>
            ) : (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={onDisconnect}
                  className="w-full py-2.5 px-4 rounded-xl bg-app-red/15 hover:bg-app-red/25 text-app-red border border-app-red/40 font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer shadow-sm"
                >
                  <Unplug className="w-4 h-4" />
                  <span>{translate("Disconnect Serial Port")}</span>
                </button>

                {onHardwareReset && (
                  <button
                    type="button"
                    onClick={onHardwareReset}
                    className="w-full py-2.5 px-4 rounded-xl bg-app-orange/15 hover:bg-app-orange/25 text-app-orange border border-app-orange/40 font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer shadow-sm"
                    title={translate("Hardware Reset")}
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>{translate("Hardware Reset")}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Pie de Tarjeta */}
      <div className="pt-3 border-t border-app-grid/60 flex items-center justify-between text-xs text-app-muted font-mono">
        <span>Web Serial API (Google Chrome, Microsoft Edge, Opera)</span>
        <span className="text-app-cyan font-semibold">{translate("Direct USB Link")}</span>
      </div>
    </div>
  );
}
