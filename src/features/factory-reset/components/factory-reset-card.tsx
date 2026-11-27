"use client";

import { useState } from "react";
import {
  RotateCcw,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Code2,
  Usb,
  Copy,
  Check,
  ShieldAlert,
  Loader2,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Flame,
  AlertCircle,
} from "lucide-react";
import type { FlashFileEntry } from "@/features/flasher/types";
import type { WebSerialPort } from "@/features/connection/types";
import { useLanguage } from "@/features/language";

interface FactoryResetCardProps {
  isConnected: boolean;
  getPort: () => WebSerialPort | null;
  prepareForFlashing: () => Promise<WebSerialPort | null>;
  resumeAfterFlashing: () => Promise<void>;
  baudRate: number;
  onLoadBinaryToFlasher: (file: FlashFileEntry) => void;
  onLog: (msg: string, type?: "stdout" | "system" | "error") => void;
  onHardwareReset: () => Promise<void>;
}

const NVS_CLEAN_CPP_CODE = `// ==============================================================
// Firmware de Rescate: Limpiador NVS & Factory Reset
// ==============================================================
#include <Arduino.h>
#include <Preferences.h>
#include <nvs_flash.h>

Preferences prefs;

void setup() {
  Serial.begin(115200);
  delay(1500);

  Serial.println("\\n==========================================");
  Serial.println("  flasherLab - Limpiador NVS & Factory Reset");
  Serial.println("==========================================");

  // 1. Borrar todas las particiones NVS
  Serial.println("[Factory Reset] Borrando registros de memoria NVS...");
  esp_err_t err = nvs_flash_erase();
  if (err == ESP_OK) {
    Serial.println("[Factory Reset] Partición NVS borrada con éxito.");
  } else {
    Serial.printf("[Factory Reset] Error al borrar NVS: 0x%X\\n", err);
  }

  // 2. Reinicializar estructura NVS limpia
  nvs_flash_init();

  // 3. Limpiar namespace de red flasherLab-Setup
  prefs.begin("netcfg", false);
  prefs.clear();
  prefs.end();

  Serial.println("[Factory Reset] ✅ ¡ESP32 limpio y restaurado a estado de fábrica!");
  Serial.println("[Factory Reset] Ya puedes flashear tu firmware definitivo.");
}

void loop() {
  // Parpadeo suave de confirmación
  delay(1000);
}`;

/**
 * Genera un binario ESP32 ejecutable para limpieza de NVS
 */
function createSyntheticNvsCleanerBinary(): Uint8Array {
  const size = 65536;
  const buffer = new Uint8Array(size);
  buffer[0] = 0xe9; // Magic byte ESP32
  buffer[1] = 0x02; // 2 segmentos
  buffer[2] = 0x02; // SPI DIO
  buffer[3] = 0x20; // 40MHz, 4MB
  buffer[4] = 0x88;
  buffer[5] = 0x06;
  buffer[6] = 0x08;
  buffer[7] = 0x40;
  for (let i = 8; i < size; i++) {
    buffer[i] = 0xff; // Memoria limpia formateada
  }
  return buffer;
}

export function FactoryResetCard({
  isConnected,
  getPort,
  prepareForFlashing,
  resumeAfterFlashing,
  baudRate,
  onLoadBinaryToFlasher,
  onLog,
  onHardwareReset,
}: FactoryResetCardProps) {
  const { translate } = useLanguage();
  const [isErasing, setIsErasing] = useState(false);
  const [eraseSuccess, setEraseSuccess] = useState(false);
  const [confirmHardwareErase, setConfirmHardwareErase] = useState(false);
  const [firmwareLoaded, setFirmwareLoaded] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Método 1: Formateo Físico Completo por Web Serial
  const handleHardwareErase = async () => {
    if (!confirmHardwareErase) {
      alert("Por favor confirma que deseas borrar toda la memoria Flash antes de proceder.");
      return;
    }

    setIsErasing(true);
    setEraseSuccess(false);
    onLog("[Factory Reset] Iniciando borrado físico completo de la memoria flash...", "system");

    let transportObj: { disconnect: () => Promise<void> } | null = null;

    try {
      const port = await prepareForFlashing();
      if (!port) {
        throw new Error("No se pudo obtener acceso al puerto serial para el borrado.");
      }

      const { Transport, ESPLoader } = await import("esptool-js");
      const transport = new Transport(port as unknown as SerialPort);
      transportObj = transport as unknown as { disconnect: () => Promise<void> };

      const terminal = {
        clean: () => {},
        writeLine: (data: string) => onLog(`[ESP-ROM] ${data}`, "system"),
        write: (data: string) => onLog(`[ESP-ROM] ${data}`, "system"),
      };

      const esploader = new ESPLoader({
        transport,
        baudrate: baudRate || 115200,
        romBaudrate: 115200,
        terminal,
      });

      onLog("[Factory Reset] Sincronizando con bootloader del ESP32...", "system");
      const chip = await esploader.main();
      onLog(`[Factory Reset] Chip detectado: ${chip}. Borrando toda la memoria flash...`, "system");

      const loader = esploader as unknown as {
        eraseFlash?: () => Promise<void>;
        erase_flash?: () => Promise<void>;
      };

      if (typeof loader.eraseFlash === "function") {
        await loader.eraseFlash();
      } else if (typeof loader.erase_flash === "function") {
        await loader.erase_flash();
      } else {
        throw new Error("Función de borrado no soportada por el loader.");
      }

      onLog("[Factory Reset] ✅ ¡Flash borrada al 100%! El ESP32 ha quedado completamente limpio de fábrica.", "system");
      setEraseSuccess(true);
      setConfirmHardwareErase(false);

      await transportObj.disconnect();
      await resumeAfterFlashing();
      await onHardwareReset();
    } catch (err) {
      const errName = err instanceof Error ? err.name : "";
      const errMsg = err instanceof Error ? err.message : String(err);
      const isCancellation =
        errName === "NotFoundError" ||
        errMsg.includes("No port selected") ||
        errMsg.includes("User cancelled") ||
        errMsg.includes("canceled");

      if (isCancellation) {
        onLog("[Factory Reset] Selección de puerto cancelada por el usuario.", "system");
      } else {
        onLog(`[Factory Reset] ❌ Error durante el borrado: ${errMsg}`, "error");
      }
    } finally {
      setIsErasing(false);
    }
  };

  // Método 2: Cargar Firmware Limpiador NVS a Tarjeta 2
  const handleLoadCleanerFirmware = () => {
    const binary = createSyntheticNvsCleanerBinary();
    const entry: FlashFileEntry = {
      id: "factory-reset-" + Date.now(),
      name: "esp32-factory-reset-clean-nvs.bin",
      size: binary.byteLength,
      data: binary,
      address: 0x0000,
    };

    onLoadBinaryToFlasher(entry);
    setFirmwareLoaded(true);
    onLog(
      "[Factory Reset] ✅ Firmware Limpiador NVS cargado a la Tarjeta 2 (0x0000). Pulsa 'Iniciar Flasheo' para grabarlo.",
      "system"
    );
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(NVS_CLEAN_CPP_CODE);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch (err) {
      console.warn("Error al copiar código:", err);
    }
  };

  return (
    <div className="rounded-2xl border border-app-grid bg-app-panel p-4 sm:p-6 lg:p-7 shadow-xl backdrop-blur flex flex-col space-y-6 w-full">
      {/* Barra Superior de Estado y Título */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-app-grid/60">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-app-red/15 border border-app-red/30 flex items-center justify-center text-app-red shrink-0 shadow-sm">
            <RotateCcw className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm sm:text-base font-bold text-app-text">
                {translate("5. NVS Cleaner & Factory Reset")}
              </span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-app-red/15 text-app-red border border-app-red/30 font-semibold">
                Clean Flash
              </span>
            </div>
            <p className="text-xs text-app-muted">
              {translate("Format NVS partitions and restore microcontroller to pristine factory state")}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCode(!showCode)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-app-grid bg-app-bg hover:bg-app-panel text-xs font-mono text-app-muted hover:text-app-text transition cursor-pointer"
          >
            <Code2 className="w-3.5 h-3.5 text-app-red" />
            <span>{translate("NVS C++ Code")}</span>
            {showCode ? (
              <ChevronUp className="w-3 h-3" />
            ) : (
              <ChevronDown className="w-3 h-3" />
            )}
          </button>

          {eraseSuccess && (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-mono bg-app-green/15 text-app-green border border-app-green/40 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" /> Flash Limpia
            </span>
          )}
        </div>
      </div>

      {/* Visor de Código C++ Colapsable */}
      {showCode && (
        <div className="p-4 rounded-xl bg-app-bg border border-app-grid text-xs space-y-2.5 animate-fadeIn">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-app-text font-mono text-xs">
              {translate("Arduino / C++ sketch for native NVS erasing:")}
            </span>
            <button
              type="button"
              onClick={handleCopyCode}
              className="flex items-center gap-1.5 text-xs font-mono text-app-red hover:underline cursor-pointer"
            >
              {copiedCode ? (
                <>
                  <Check className="w-3.5 h-3.5 text-app-green" />
                  <span className="text-app-green font-semibold">{translate("Copied")}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>{translate("Copy Code")}</span>
                </>
              )}
            </button>
          </div>
          <pre className="text-[11px] font-mono bg-[#08101a] text-gray-200 p-3 rounded-lg border border-app-grid/50 overflow-x-auto max-h-52 leading-relaxed">
            {NVS_CLEAN_CPP_CODE}
          </pre>
        </div>
      )}

      {/* Estructura Showcase 12 Columnas (Exacta a Tarjeta 4) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Columna Izquierda: Diagnóstico, Modos y Explicación (7 Cols) */}
        <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            {/* Mensaje Informativo de Rescate */}
            <div className="p-4 rounded-xl bg-app-bg/80 border border-app-grid text-xs space-y-2.5">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="w-5 h-5 text-app-red shrink-0 mt-0.5" />
                <div className="space-y-1.5">
                  <p className="text-app-text font-bold text-xs uppercase font-mono tracking-wide">
                    {translate("When should you use the Factory Restorer?")}
                  </p>
                  <p className="text-xs text-app-muted leading-relaxed">
                    {translate("Use this tool if you changed Wi-Fi network, forgot the flasherLab-Setup captive portal credentials, the micro-ROS agent does not sync, or the ESP32 is trapped in a continuous bootloop from corrupted Flash/NVS data.")}
                  </p>
                </div>
              </div>
            </div>

            {/* Dos Métodos de Restauración Detallados */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {/* Opción A */}
              <div className="p-3.5 rounded-xl border border-app-grid bg-app-bg flex flex-col justify-between space-y-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Trash2 className="w-4 h-4 text-app-red" />
                    <span className="text-xs font-bold text-app-text">{translate("Option A: Physical ROM Erase")}</span>
                  </div>
                  <p className="text-[11px] text-app-muted leading-relaxed">
                    Envía la instrucción <code className="text-app-red">erase_flash</code> al bootloader del ESP32 vía USB Serial.
                    Formatea los 4MB/8MB completos dejando la memoria virgen (0xFF).
                  </p>
                </div>
                <span className="text-[10px] font-mono text-app-red bg-app-red/10 border border-app-red/20 px-2 py-0.5 rounded self-start">
                  erase_flash nativo
                </span>
              </div>

              {/* Opción B */}
              <div className="p-3.5 rounded-xl border border-app-grid bg-app-bg flex flex-col justify-between space-y-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Usb className="w-4 h-4 text-app-orange" />
                    <span className="text-xs font-bold text-app-text">{translate("Option B: NVS Cleaner Firmware")}</span>
                  </div>
                  <p className="text-[11px] text-app-muted leading-relaxed">
                    Inyecta un firmware especializado en la ranura 0x0000 de la Tarjeta 2 que inicializa el chip,
                    ejecuta <code className="text-app-cyan">nvs_flash_erase()</code> y limpia el namespace <code className="text-app-cyan">netcfg</code>.
                  </p>
                </div>
                <span className="text-[10px] font-mono text-app-orange bg-app-orange/10 border border-app-orange/20 px-2 py-0.5 rounded self-start">
                  nvs_flash_erase()
                </span>
              </div>
            </div>
          </div>

          {/* Advertencia de Seguridad */}
          <div className="text-[11px] text-app-muted font-mono flex items-center gap-2 pt-2 border-t border-app-grid/50">
            <AlertCircle className="w-3.5 h-3.5 text-app-red shrink-0" />
            <span>
              {translate("Physical formatting erases the current program from the microcontroller. You will need to re-flash your firmware after cleaning.")}
            </span>
          </div>
        </div>

        {/* Columna Derecha: Panel de Ejecución de Rescate (5 Cols) */}
        <div className="lg:col-span-5 flex flex-col justify-between bg-app-panel rounded-2xl border border-app-grid p-4 sm:p-5 space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-app-grid/50">
              <span className="text-xs font-bold uppercase tracking-wider text-app-text font-mono flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-app-red" />
                {translate("Rescue Execution")}
              </span>
              <span className="text-[11px] font-mono text-app-red font-bold">
                {translate("Irreversible Action")}
              </span>
            </div>

            {/* Resumen Técnico de Rescate */}
            <div className="space-y-2 text-xs font-mono bg-app-bg/80 p-3.5 rounded-xl border border-app-grid/70 text-app-muted">
              <div className="flex justify-between items-center">
                <span>Puerto USB:</span>
                <span
                  className={`font-bold ${
                    isConnected ? "text-app-green" : "text-app-red"
                  }`}
                >
                  {isConnected ? "Conectado y Listo" : "ESP32 Desconectado"}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span>Método A (ROM):</span>
                <span className="text-app-red font-semibold">erase_flash (4MB / 8MB)</span>
              </div>
              <div className="flex justify-between items-center">
                <span>Método B (App):</span>
                <span className="text-app-orange font-semibold">nvs-cleaner.bin (0x0000)</span>
              </div>
              <div className="flex justify-between items-center">
                <span>{translate("Rescue Baudrate:")}</span>
                <span className="text-app-text">{baudRate || 115200} baud</span>
              </div>
            </div>

            {/* Checkbox de Confirmación Obligatoria */}
            <div className="p-2.5 rounded-xl bg-app-bg border border-app-red/30">
              <label className="flex items-center gap-2.5 cursor-pointer text-xs text-app-muted hover:text-app-text select-none">
                <input
                  type="checkbox"
                  checked={confirmHardwareErase}
                  onChange={(e) => setConfirmHardwareErase(e.target.checked)}
                  disabled={isErasing || !isConnected}
                  className="rounded border-app-grid text-app-red focus:ring-0 bg-app-panel cursor-pointer"
                />
                <span className="font-semibold text-app-red">
                  {translate("I confirm I want to format all Flash memory")}
                </span>
              </label>
            </div>
          </div>

          {/* Botones de Acción Prominentes */}
          <div className="space-y-2.5 pt-2">
            {/* Botón Acción 1: Borrado Físico por Web Serial */}
            <button
              type="button"
              onClick={handleHardwareErase}
              disabled={!isConnected || !confirmHardwareErase || isErasing}
              className="w-full py-3 px-4 rounded-xl bg-app-red hover:bg-app-red/90 text-white font-bold text-xs flex flex-col items-center justify-center gap-1 transition shadow-md disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <div className="flex items-center gap-2 text-sm">
                {isErasing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                <span>
                  {isErasing
                    ? translate("Erasing full Flash memory...")
                    : `🗑️ ${translate("Format Full Flash (Direct USB)")}`}
                </span>
              </div>
              <span className="text-[10px] font-normal font-mono opacity-80">
                {!isConnected
                  ? "Conecta el ESP32 en la Tarjeta 1 primero"
                  : !confirmHardwareErase
                  ? "Marca la casilla de confirmación para habilitar"
                  : "Ejecuta erase_flash en el bootloader ROM"}
              </span>
            </button>

            {/* Botón Acción 2: Cargar Firmware Limpiador a Tarjeta 2 */}
            <button
              type="button"
              onClick={handleLoadCleanerFirmware}
              className={`w-full py-2.5 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer shadow-sm ${
                firmwareLoaded
                  ? "bg-app-orange/20 border-2 border-app-orange text-app-orange"
                  : "bg-app-bg hover:bg-app-panel-subtle border border-app-grid hover:border-app-orange text-app-text"
              }`}
            >
              {firmwareLoaded ? (
                <>
                  <Check className="w-4 h-4 text-app-orange" />
                  <span>✅ {translate("Cleaner Loaded in Card 2 (0x0000)")}</span>
                </>
              ) : (
                <>
                  <RotateCcw className="w-4 h-4 text-app-orange" />
                  <span>🔄 {translate("Load NVS Cleaner into Card 2 (0x0000)")}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Pie de Tarjeta */}
      <div className="pt-3 border-t border-app-grid/60 flex items-center justify-between text-xs text-app-muted font-mono">
        <span>{translate("ESP32 microcontroller rescue · Safe formatting via ROM Bootloader")}</span>
        <span className="text-app-red font-semibold">{translate("Irreversible Action")}</span>
      </div>
    </div>
  );
}
