"use client";

import { useState, useCallback, useRef } from "react";
import type { ESPLoader, Transport } from "esptool-js";
import type { EspDeviceInfo, ConnectionState, WebSerialPort } from "../types";

export function useEspConnection(onLog?: (msg: string, type?: "stdout" | "system" | "error") => void) {
  const [state, setState] = useState<ConnectionState>("disconnected");
  const [deviceInfo, setDeviceInfo] = useState<EspDeviceInfo | null>(null);
  const [baudRate, setBaudRate] = useState<number>(115200);
  const [error, setError] = useState<string | null>(null);

  const serialPortRef = useRef<WebSerialPort | null>(null);
  const readerRef = useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null);
  const isReadingRef = useRef<boolean>(false);
  const esploaderRef = useRef<ESPLoader | null>(null);
  const transportRef = useRef<Transport | null>(null);

  const log = useCallback((message: string, type: "stdout" | "system" | "error" = "system") => {
    if (onLog) {
      onLog(message, type);
    }
  }, [onLog]);

  // Bucle de lectura continua de caracteres del monitor serie
  const startReader = useCallback(async (port: WebSerialPort) => {
    if (!port || !port.readable) return;
    isReadingRef.current = true;

    try {
      const decoder = new TextDecoder();
      let buffer = "";

      while (port.readable && isReadingRef.current) {
        try {
          const reader = port.readable.getReader();
          readerRef.current = reader;

          while (isReadingRef.current) {
            const { value, done } = await reader.read();
            if (done) break;
            if (value) {
              buffer += decoder.decode(value, { stream: true });
              const lines = buffer.split("\n");
              buffer = lines.pop() || "";
              for (const line of lines) {
                const clean = line.replace(/\r$/, "");
                if (clean.length > 0) {
                  log(clean, "stdout");
                }
              }
            }
          }
        } catch (readErr: unknown) {
          if (!isReadingRef.current) break;
          console.warn("Read error or stream reset:", readErr);
          break;
        } finally {
          if (readerRef.current) {
            try {
              readerRef.current.releaseLock();
            } catch {
              /* ignore lock release error */
            }
            readerRef.current = null;
          }
        }
      }
    } catch (e: unknown) {
      console.warn("Serial reader error:", e);
    }
  }, [log]);

  const stopReader = useCallback(async () => {
    isReadingRef.current = false;
    if (readerRef.current) {
      try {
        await readerRef.current.cancel();
      } catch {
        /* ignore cancel error */
      }
      try {
        readerRef.current.releaseLock();
      } catch {
        /* ignore lock release error */
      }
      readerRef.current = null;
    }
  }, []);

  // Reinicio por hardware físico (EN / IO0)
  const hardwareReset = useCallback(async () => {
    const port = serialPortRef.current || (transportRef.current?.device as unknown as WebSerialPort | undefined);
    if (!port) {
      log("[Reset] No hay puerto serie abierto.", "error");
      return;
    }
    try {
      log("[Reset] Enviando pulso de reinicio por hardware (RTS=EN, DTR=IO0)...", "system");

      // 1. Poner EN en nivel bajo (GND) para resetear el microcontrolador
      await port.setSignals({ requestToSend: true, dataTerminalReady: false });
      await new Promise((r) => setTimeout(r, 120));

      // 2. Liberar EN a nivel ALTO (3.3V) para que arranque el código de usuario
      await port.setSignals({ requestToSend: false, dataTerminalReady: false });
      await new Promise((r) => setTimeout(r, 80));

      log("[Reset] ¡ESP32 reiniciado! Ejecutando aplicación del usuario.", "system");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      log(`[Reset Error] Error al conmutar líneas DTR/RTS: ${msg}`, "error");
    }
  }, [log]);

  const disconnect = useCallback(async () => {
    try {
      log("[WebSerial] Desconectando dispositivo...", "system");
      await stopReader();

      if (transportRef.current) {
        try {
          await transportRef.current.disconnect();
        } catch {
          /* ignore disconnect error */
        }
        transportRef.current = null;
      }

      if (serialPortRef.current) {
        try {
          await serialPortRef.current.close();
        } catch {
          /* ignore port close error */
        }
        serialPortRef.current = null;
      }
    } catch (e: unknown) {
      console.warn("Error durante desconexión:", e);
    } finally {
      esploaderRef.current = null;
      setDeviceInfo(null);
      setState("disconnected");
      log("[WebSerial] Puerto serie cerrado.", "system");
    }
  }, [log, stopReader]);

  // Conectar en modo Monitor Serie / Ejecución Activa
  const connect = useCallback(async () => {
    setError(null);
    if (typeof window === "undefined" || !("serial" in navigator)) {
      const err = "Web Serial API no soportada. Abre esta página en Google Chrome o Microsoft Edge.";
      setError(err);
      log(`[Error] ${err}`, "error");
      return;
    }

    try {
      setState("connecting");
      log("[WebSerial] Solicitando selección de puerto COM/USB...", "system");

      const nav = navigator as unknown as {
        serial: { requestPort: (opts: Record<string, unknown>) => Promise<WebSerialPort> };
      };
      const serialPort = await nav.serial.requestPort({});
      serialPortRef.current = serialPort;

      log(`[WebSerial] Abriendo puerto serie a ${baudRate} baud...`, "system");
      await serialPort.open({ baudRate });

      try {
        await serialPort.setSignals({ requestToSend: false, dataTerminalReady: false });
      } catch (sigErr: unknown) {
        console.warn("No se pudieron setear señales iniciales:", sigErr);
      }

      const info: EspDeviceInfo = {
        chipName: "ESP32 (Modo Ejecución)",
        macAddress: "USB Serial Activo",
        flashSize: "4MB (Auto)",
        crystalFreq: "40 MHz",
      };

      setDeviceInfo(info);
      setState("connected");
      log("[WebSerial] ¡Conexión establecida con éxito!", "system");
      log("[WebSerial] Modo Monitor Serie activo: El ESP32 continúa ejecutando su código.", "system");

      startReader(serialPort);
    } catch (err: unknown) {
      const errName = err instanceof Error ? err.name : "";
      const errMsg = err instanceof Error ? err.message : String(err);
      const isUserCancellation =
        errName === "NotFoundError" ||
        errMsg.includes("No port selected") ||
        errMsg.includes("User cancelled") ||
        errMsg.includes("canceled");

      if (isUserCancellation) {
        // Evitamos llamar a console.error para no disparar el overlay de desarrollo de Next.js
        setError(
          "No se seleccionó ninguna tarjeta ESP32. Por favor haz clic en 'Conectar ESP32' y selecciona el puerto serie USB en la ventana emergente."
        );
        setState("disconnected");
        log("[WebSerial] Selección de puerto cancelada o sin tarjeta seleccionada.", "system");
      } else {
        console.warn("[WebSerial] Fallo de conexión:", err);
        setError(errMsg);
        setState("error");
        log(`[WebSerial Error] ${errMsg}`, "error");
      }
      await disconnect();
    }
  }, [baudRate, disconnect, log, startReader]);

  // Enviar comando de texto por serial
  const sendSerialCommand = useCallback(async (command: string) => {
    const port = serialPortRef.current;
    if (!port || !port.writable) {
      log("[Serial] No se puede enviar: puerto no disponible o no conectado.", "error");
      return;
    }
    try {
      const encoder = new TextEncoder();
      const writer = port.writable.getWriter();
      await writer.write(encoder.encode(command + "\r\n"));
      writer.releaseLock();
      log(command, "stdout");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      log(`[Serial Error] Fallo al enviar comando: ${msg}`, "error");
    }
  }, [log]);

  // Preparar puerto para flashear
  const prepareForFlashing = useCallback(async () => {
    log("[Flasher] Conmutando a Modo Grabación (esptool-js)...", "system");
    await stopReader();
    if (serialPortRef.current) {
      try {
        await serialPortRef.current.close();
      } catch {
        /* ignore close error */
      }
    }
    return serialPortRef.current;
  }, [log, stopReader]);

  // Restaurar puerto a modo Monitor Serie tras flashear
  const resumeAfterFlashing = useCallback(async () => {
    log("[WebSerial] Restaurando Modo Monitor Serie...", "system");
    const port = serialPortRef.current;
    if (port) {
      try {
        await port.open({ baudRate });
        await port.setSignals({ requestToSend: false, dataTerminalReady: false });
        startReader(port);
        log("[WebSerial] Monitor serie reconectado. Firmware en ejecución.", "system");
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        log(`[WebSerial] Error al reanudar monitor serie: ${msg}`, "error");
      }
    }
  }, [baudRate, log, startReader]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Cambio dinámico de velocidad en caliente o en frío
  const changeBaudRate = useCallback(
    async (newRate: number) => {
      setBaudRate(newRate);
      const port = serialPortRef.current;
      if (!port || state !== "connected") {
        return;
      }

      log(`[WebSerial] Conmutando velocidad serie a ${newRate} baud...`, "system");
      try {
        await stopReader();
        try {
          await port.close();
        } catch (closeErr) {
          console.warn("Aviso al cerrar puerto para cambio de baudios:", closeErr);
        }
        await port.open({ baudRate: newRate });
        try {
          await port.setSignals({ requestToSend: false, dataTerminalReady: false });
        } catch {}
        startReader(port);
        log(`[WebSerial] ✅ Velocidad reconfigurada a ${newRate} baud exitosamente.`, "system");
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        log(`[WebSerial Error] Error al cambiar velocidad a ${newRate} baud: ${msg}`, "error");
      }
    },
    [state, stopReader, startReader, log]
  );

  return {
    state,
    deviceInfo,
    baudRate,
    setBaudRate,
    changeBaudRate,
    connect,
    disconnect,
    hardwareReset,
    sendSerialCommand,
    prepareForFlashing,
    resumeAfterFlashing,
    error,
    clearError,
    serialPortRef,
    esploaderRef,
    transportRef,
  };
}
