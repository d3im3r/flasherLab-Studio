"use client";

import { Usb, Unplug, AlertCircle, Cpu, Wifi, Hash, RotateCcw } from "lucide-react";
import type { EspDeviceInfo, ConnectionState } from "../types";
import { StatusBadge } from "@/shared/components/status-badge";

interface DeviceConnectCardProps {
  state: ConnectionState;
  deviceInfo: EspDeviceInfo | null;
  baudRate: number;
  onBaudRateChange: (baud: number) => void;
  onConnect: () => void;
  onDisconnect: () => void;
  onHardwareReset?: () => void;
  error: string | null;
}

const COMMON_BAUDRATES = [115200, 230400, 460800, 921600];

export function DeviceConnectCard({
  state,
  deviceInfo,
  baudRate,
  onBaudRateChange,
  onConnect,
  onDisconnect,
  onHardwareReset,
  error,
}: DeviceConnectCardProps) {
  const isConnected = state === "connected";
  const isConnecting = state === "connecting";

  return (
    <div className="rounded-xl border border-app-grid bg-app-panel p-5 shadow-xl backdrop-blur flex flex-col justify-between h-full">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-app-grid/60">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-app-cyan/10 border border-app-cyan/30 flex items-center justify-center text-app-cyan">
              <Usb className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-app-text">1. Conexión Web Serial</h2>
              <p className="text-xs text-app-muted">Enlace USB directo con el ESP32</p>
            </div>
          </div>
          <StatusBadge status={state === "connecting" ? "connecting" : isConnected ? "connected" : state === "error" ? "error" : "idle"} />
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-app-red/15 border border-app-red/30 text-app-red text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-4 space-y-4">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="baudrate-select" className="text-app-muted">Velocidad Flasheo (Baud):</label>
            <select
              id="baudrate-select"
              value={baudRate}
              disabled={isConnected || isConnecting}
              onChange={(e) => onBaudRateChange(Number(e.target.value))}
              className="bg-app-bg border border-app-grid rounded px-3 py-1.5 text-app-text text-xs font-mono focus:border-app-cyan focus:outline-none disabled:opacity-50"
            >
              {COMMON_BAUDRATES.map((rate) => (
                <option key={rate} value={rate}>
                  {rate} baud {rate === 921600 ? "(Rápido)" : rate === 115200 ? "(Seguro)" : ""}
                </option>
              ))}
            </select>
          </div>

          {/* Información del Dispositivo */}
          {isConnected && deviceInfo ? (
            <div className="p-3.5 rounded-lg bg-app-bg border border-app-grid text-xs space-y-2.5 font-mono">
              <div className="flex items-center justify-between">
                <span className="text-app-muted flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 text-app-green" /> Chip Modelo:
                </span>
                <span className="font-semibold text-app-green">{deviceInfo.chipName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-app-muted flex items-center gap-1.5">
                  <Hash className="w-3.5 h-3.5 text-app-cyan" /> MAC Address:
                </span>
                <span className="text-app-text">{deviceInfo.macAddress}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-app-muted flex items-center gap-1.5">
                  <Wifi className="w-3.5 h-3.5 text-app-orange" /> Flash / Crystal:
                </span>
                <span className="text-app-text">
                  {deviceInfo.flashSize} · {deviceInfo.crystalFreq}
                </span>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-lg bg-app-bg/60 border border-dashed border-app-grid text-xs text-app-muted flex items-center justify-center text-center">
              Conecta tu ESP32 por USB y pulsa conectar para sincronizar.
            </div>
          )}
        </div>
      </div>

      <div className="mt-5 pt-3 border-t border-app-grid/60 flex gap-2">
        {!isConnected ? (
          <button
            onClick={onConnect}
            disabled={isConnecting}
            className="w-full py-2.5 px-4 rounded-lg bg-app-cyan hover:bg-app-cyan/90 active:bg-app-cyan/80 text-[#FFFFFF] font-semibold text-xs flex items-center justify-center gap-2 transition shadow-[0_0_15px_rgba(34,211,238,0.25)] disabled:opacity-50 cursor-pointer"
          >
            <Usb className="w-4 h-4" />
            {isConnecting ? "Sincronizando..." : "Conectar ESP32 (Web Serial)"}
          </button>
        ) : (
          <>
            <button
              onClick={onDisconnect}
              className="flex-1 py-2.5 px-4 rounded-lg bg-app-bg hover:bg-app-bg/80 text-app-red border border-app-red/40 font-medium text-xs flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Unplug className="w-4 h-4" />
              Desconectar
            </button>
            {onHardwareReset && (
              <button
                onClick={onHardwareReset}
                className="py-2.5 px-3.5 rounded-lg bg-app-orange/15 hover:bg-app-orange/25 text-app-orange border border-app-orange/40 font-medium text-xs flex items-center gap-1.5 transition cursor-pointer"
                title="Pulsar líneas EN/RTS para reiniciar la placa física"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Físico</span>
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
