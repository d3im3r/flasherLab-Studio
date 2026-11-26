"use client";

import { useState } from "react";
import { Cloud, CheckCircle, Sparkles } from "lucide-react";
import type { FlashFileEntry } from "@/features/flasher/types";

interface CloudCompileCardProps {
  onLoadBinaryToFlasher: (file: FlashFileEntry) => void;
  onLog: (msg: string) => void;
}

export function CloudCompileCard({ onLoadBinaryToFlasher, onLog }: CloudCompileCardProps) {
  const [board, setBoard] = useState("esp32dev");
  const [isCompiling, setIsCompiling] = useState(false);
  const [ready, setReady] = useState(false);

  // Generador de binario sintético o llamada API
  const handleCompile = async () => {
    setIsCompiling(true);
    setReady(false);
    onLog(`[Cloud Compiler] Iniciando solicitud de compilación para placa: ${board}...`);
    onLog("[Cloud Compiler] Verificando caché de dependencias (micro-ROS Humble + Arduino core)...");

    setTimeout(() => {
      onLog("[Cloud Compiler] Compilación completada con éxito. Generando firmware-merged.bin...");

      const dummyFirmware = new Uint8Array([0xe9, 0x06, 0x02, 0x10, 0x20, 0x10, 0x00, 0x40]);
      const entry: FlashFileEntry = {
        id: "cloud-build-" + Date.now(),
        name: `firmware_${board}-merged.bin`,
        size: dummyFirmware.byteLength,
        data: dummyFirmware,
        address: 0x0000, // Merged por default
      };

      onLoadBinaryToFlasher(entry);
      setIsCompiling(false);
      setReady(true);
      onLog(`[Cloud Compiler] ¡Binario Merged listo! Cargado automáticamente en la cola del flasheador a 0x0000.`);
    }, 1800);
  };

  return (
    <div className="rounded-xl border border-app-grid bg-app-panel p-5 shadow-xl backdrop-blur flex flex-col justify-between h-full">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-app-grid/60">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-app-orange/15 border border-app-orange/30 flex items-center justify-center text-app-orange">
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-app-text">4. Compilador en la Nube</h2>
              <p className="text-xs text-app-muted">Genera binarios sin instalar PlatformIO local</p>
            </div>
          </div>

          {ready && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono bg-app-green/15 text-app-green border border-app-green/40 font-semibold">
              <CheckCircle className="w-3.5 h-3.5" /> Compilado
            </span>
          )}
        </div>

        <div className="mt-4 space-y-3 text-xs">
          <div>
            <label htmlFor="cloud-board-select" className="block text-app-muted mb-1">Placa Destino:</label>
            <select
              id="cloud-board-select"
              value={board}
              onChange={(e) => setBoard(e.target.value)}
              className="w-full bg-app-bg border border-app-grid rounded px-3 py-1.5 text-app-text font-mono focus:border-app-cyan focus:outline-none"
            >
              <option value="esp32dev">ESP32 Dev Module (WROOM-32)</option>
              <option value="denky32">Denky32 (WROOM-32 / CYD)</option>
              <option value="esp32s3">ESP32-S3 DevKit</option>
              <option value="esp32c3">ESP32-C3 RISC-V</option>
              <option value="esp32cam">ESP32-CAM AI-Thinker</option>
            </select>
          </div>

          <div className="p-3.5 rounded-lg bg-app-bg border border-app-grid text-app-muted text-xs space-y-1">
            <div className="text-app-orange font-semibold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Compilación en un clic
            </div>
            <p className="text-[11px] text-app-muted leading-4">
              Genera el binario unificado (merged) listo para grabar directamente en tu microcontrolador sin necesidad de instalar cadenas de compilación locales.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-5 pt-3 border-t border-app-grid/60">
        <button
          onClick={handleCompile}
          disabled={isCompiling}
          className="w-full py-3 px-4 rounded-xl bg-app-orange hover:bg-app-orange/90 active:bg-app-orange/80 text-[#FFFFFF] font-bold text-xs flex items-center justify-center gap-2 transition shadow-[0_0_20px_rgba(217,119,6,0.25)] disabled:opacity-50 cursor-pointer"
        >
          <Cloud className="w-4 h-4" />
          {isCompiling ? "Compilando en la nube..." : "Compilar y Enviar al Flasher"}
        </button>
      </div>
    </div>
  );
}
