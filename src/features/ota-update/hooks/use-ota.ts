"use client";

import { useState, useCallback } from "react";
import type { OtaProgressStatus } from "../types";

export function useOta(onLog?: (msg: string) => void) {
  const [status, setStatus] = useState<OtaProgressStatus>("idle");
  const [percentage, setPercentage] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

  const log = useCallback((msg: string) => {
    if (onLog) onLog(msg);
  }, [onLog]);

  const uploadOta = useCallback(
    async (targetIp: string, file: File, endpoint = "/update", useProxy = true) => {
      if (!targetIp.trim()) {
        const err = "Por favor ingresa la IP del ESP32 en tu red local.";
        setError(err);
        log(`[OTA Error] ${err}`);
        return false;
      }

      setError(null);
      setStatus("uploading");
      setPercentage(0);

      const cleanIp = targetIp.trim().replace(/^http:\/\//, "").replace(/\/$/, "");
      const directTargetUrl = `http://${cleanIp}${endpoint}`;
      const targetUrl = useProxy
        ? `/api/ota?target=${encodeURIComponent(directTargetUrl)}`
        : directTargetUrl;

      log(`[OTA] ${useProxy ? "Vía Proxy Local" : "Conexión Directa"}: Conectando con ESP32 en ${directTargetUrl}...`);
      log(`[OTA] Preparando archivo ${file.name} (${(file.size / 1024).toFixed(1)} KB)...`);

      return new Promise<boolean>((resolve) => {
        const xhr = new XMLHttpRequest();
        const formData = new FormData();
        formData.append("update", file, file.name);

        xhr.upload.addEventListener("progress", (event) => {
          if (event.lengthComputable) {
            const pct = Math.floor((event.loaded / event.total) * 100);
            setPercentage(pct);
            if (pct % 25 === 0 || pct === 100) {
              log(`[OTA] Progreso de carga: ${pct}%`);
            }
          }
        });

        xhr.addEventListener("load", () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            log("[OTA] ¡Firmware transferido con éxito! El ESP32 se está reiniciando...");
            setStatus("success");
            setPercentage(100);
            resolve(true);
          } else {
            let detail = xhr.statusText;
            try {
              const res = JSON.parse(xhr.responseText);
              if (res.error) detail = res.error;
            } catch {
              if (xhr.responseText) detail = xhr.responseText;
            }
            const err = `Fallo en el servidor ESP32 (HTTP ${xhr.status}): ${detail}`;
            setError(err);
            setStatus("error");
            log(`[OTA Error] ${err}`);
            resolve(false);
          }
        });

        xhr.addEventListener("error", () => {
          const err = useProxy
            ? "Error de conexión con el servidor ESP32 a través del proxy. Verifica que la IP sea correcta y que el servidor OTA esté activo en el ESP32."
            : "Error de red o bloqueo de navegador (CORS / Private Network Access). Activa la casilla 'Usar Proxy Local' para eludir restricciones de navegador.";
          setError(err);
          setStatus("error");
          log(`[OTA Error] ${err}`);
          resolve(false);
        });

        xhr.addEventListener("abort", () => {
          setError("Carga OTA abortada.");
          setStatus("idle");
          log("[OTA] Carga cancelada.");
          resolve(false);
        });

        xhr.open("POST", targetUrl, true);
        xhr.send(formData);
      });
    },
    [log]
  );

  return {
    status,
    percentage,
    error,
    uploadOta,
  };
}
