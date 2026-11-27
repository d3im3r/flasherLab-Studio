"use client";

import { useState, useCallback } from "react";
import type { FlashFileEntry, FlashStatus, FlashProgress } from "../types";
import type { WebSerialPort } from "@/features/connection/types";

interface FlashOptions {
  fileArray: Array<{ data: Uint8Array; address: number }>;
  flashMode: "keep";
  flashFreq: "keep";
  flashSize: "keep";
  eraseAll: boolean;
  compress: boolean;
  reportProgress: (fileIndex: number, written: number, total: number) => void;
}

interface FlashLoader {
  main: () => Promise<string>;
  eraseFlash?: () => Promise<void>;
  erase_flash?: () => Promise<void>;
  writeFlash?: (options: FlashOptions) => Promise<void>;
  write_flash?: (options: FlashOptions) => Promise<void>;
}

interface FlasherEngineProps {
  getPort: () => WebSerialPort | null;
  prepareForFlashing?: () => Promise<WebSerialPort | null>;
  resumeAfterFlashing?: () => Promise<void>;
  onLog?: (msg: string, type?: "stdout" | "system" | "error") => void;
  baudRate?: number;
}

export function useFlasher({
  getPort,
  prepareForFlashing,
  resumeAfterFlashing,
  onLog,
  baudRate = 460800,
}: FlasherEngineProps) {
  const [status, setStatus] = useState<FlashStatus>("idle");
  const [progress, setProgress] = useState<FlashProgress>({
    percentage: 0,
    writtenBytes: 0,
    totalBytes: 0,
    currentFileIndex: 0,
    totalFiles: 0,
    statusText: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [eraseAll, setEraseAll] = useState<boolean>(false);
  const [autoReset, setAutoReset] = useState<boolean>(true);

  const log = useCallback((msg: string, type: "stdout" | "system" | "error" = "system") => {
    if (onLog) onLog(msg, type);
  }, [onLog]);

  const flashFiles = useCallback(async (files: FlashFileEntry[]) => {
    let port = getPort();
    if (!port) {
      const err = "No hay ningún ESP32 conectado. Conecta el dispositivo primero.";
      setError(err);
      log(`[Flasher Error] ${err}`, "error");
      return false;
    }

    if (!files.length) {
      const err = "No has cargado ningún archivo binario (.bin).";
      setError(err);
      log(`[Flasher Error] ${err}`, "error");
      return false;
    }

    let activeTransport: { disconnect: () => Promise<void>; device?: WebSerialPort } | null = null;

    try {
      setError(null);
      setStatus("writing");
      log(`[Flasher] Iniciando proceso de flasheo para ${files.length} archivo(s)...`, "system");

      if (prepareForFlashing) {
        port = await prepareForFlashing();
      }

      if (!port) {
        throw new Error("No se pudo obtener el puerto para el flasheo.");
      }

      const { Transport, ESPLoader } = await import("esptool-js");
      const transport = new Transport(port as unknown as SerialPort);
      activeTransport = transport as unknown as { disconnect: () => Promise<void>; device?: WebSerialPort };

      const terminal = {
        clean: () => {},
        writeLine: (data: string) => log(`[ESP-ROM] ${data}`, "system"),
        write: (data: string) => log(`[ESP-ROM] ${data}`, "system"),
      };

      const esploader = new ESPLoader({
        transport,
        baudrate: baudRate,
        romBaudrate: 115200,
        terminal,
      });

      log("[Flasher] Sincronizando con el bootloader del ESP32...", "system");
      const chip = await esploader.main();
      log(`[Flasher] Chip conectado: ${chip}`, "system");

      const fileArray = files.map((f) => {
        const uint8Data = f.data instanceof Uint8Array ? f.data : new Uint8Array(f.data);
        return {
          data: uint8Data,
          address: f.address,
        };
      });

      const totalBytes = files.reduce((acc, f) => acc + f.size, 0);

      setProgress({
        percentage: 0,
        writtenBytes: 0,
        totalBytes,
        currentFileIndex: 0,
        totalFiles: files.length,
        statusText: "Preparando memoria flash...",
      });

      const loader = esploader as unknown as FlashLoader;

      if (eraseAll) {
        setStatus("erasing");
        log("[Flasher] Borrando flash completa...", "system");
        setProgress((prev) => ({ ...prev, statusText: "Borrando flash completa..." }));
        if (typeof loader.eraseFlash === "function") {
          await loader.eraseFlash();
        } else if (typeof loader.erase_flash === "function") {
          await loader.erase_flash();
        }
        log("[Flasher] Flash borrada con éxito.", "system");
      }

      setStatus("writing");

      const flashOptions: FlashOptions = {
        fileArray,
        flashMode: "keep",
        flashFreq: "keep",
        flashSize: "keep",
        eraseAll: false,
        compress: true,
        reportProgress: (fileIndex: number, written: number, total: number) => {
          const pct = Math.floor((written / total) * 100);
          setProgress({
            percentage: pct,
            writtenBytes: written,
            totalBytes: total,
            currentFileIndex: fileIndex + 1,
            totalFiles: files.length,
            statusText: `Escribiendo archivo ${fileIndex + 1}/${files.length} (${pct}%)...`,
          });
        },
      };

      if (typeof loader.writeFlash === "function") {
        await loader.writeFlash(flashOptions);
      } else if (typeof loader.write_flash === "function") {
        await loader.write_flash(flashOptions);
      } else {
        throw new Error("El método writeFlash no está disponible en la instancia de ESPLoader.");
      }

      log("[Flasher] ¡Flasheo completado con éxito!", "system");
      setStatus("done");
      setProgress((prev) => ({
        ...prev,
        percentage: 100,
        statusText: "¡Firmware grabado exitosamente!",
      }));

      // Reinicio de hardware físico para arrancar el firmware si autoReset está habilitado
      if (autoReset) {
        try {
          log("[Flasher] Enviando pulso de reinicio por hardware (RTS=EN, DTR=IO0)...", "system");
          const dev = activeTransport.device;
          if (dev) {
            await dev.setSignals({ requestToSend: true, dataTerminalReady: false });
            await new Promise((r) => setTimeout(r, 120));
            await dev.setSignals({ requestToSend: false, dataTerminalReady: false });
            await new Promise((r) => setTimeout(r, 80));
          }
        } catch (resetErr: unknown) {
          console.warn("Reset aviso:", resetErr);
        }
      } else {
        log("[Flasher] Auto-reset deshabilitado por el usuario. El ESP32 permanece en modo bootloader.", "system");
      }

      try {
        await activeTransport.disconnect();
      } catch {
        /* ignore disconnect error */
      }

      if (resumeAfterFlashing) {
        await resumeAfterFlashing();
      }

      return true;
    } catch (err: unknown) {
      const errName = err instanceof Error ? err.name : "";
      const errMsg = err instanceof Error ? err.message : String(err);
      const isCancellation =
        errName === "NotFoundError" ||
        errMsg.includes("No port selected") ||
        errMsg.includes("User cancelled") ||
        errMsg.includes("canceled");

      if (!isCancellation) {
        console.warn("Flasher warning/error:", err);
      }
      setError(
        isCancellation
          ? "No se seleccionó ningún puerto COM/USB para flashear."
          : errMsg
      );
      setStatus("error");
      log(
        isCancellation
          ? "[Flasher] Selección de puerto cancelada por el usuario."
          : `[Flasher Error] ${errMsg}`,
        isCancellation ? "system" : "error"
      );

      if (activeTransport) {
        try {
          await activeTransport.disconnect();
        } catch {
          /* ignore disconnect error */
        }
      }

      if (resumeAfterFlashing) {
        await resumeAfterFlashing();
      }

      return false;
    }
  }, [baudRate, eraseAll, autoReset, getPort, log, prepareForFlashing, resumeAfterFlashing]);

  const resetStatus = useCallback(() => {
    setStatus("idle");
    setError(null);
    setProgress({
      percentage: 0,
      writtenBytes: 0,
      totalBytes: 0,
      currentFileIndex: 0,
      totalFiles: 0,
      statusText: "",
    });
  }, []);

  return {
    status,
    progress,
    error,
    eraseAll,
    setEraseAll,
    autoReset,
    setAutoReset,
    flashFiles,
    resetStatus,
  };
}
