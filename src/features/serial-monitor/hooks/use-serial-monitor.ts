"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import type { SerialLogMessage, SerialMonitorState } from "../types";

export function useSerialMonitor(maxLines = 500) {
  const [logs, setLogs] = useState<SerialLogMessage[]>([]);
  const [monitorState, setMonitorState] = useState<SerialMonitorState>("closed");
  const [autoScroll, setAutoScroll] = useState<boolean>(true);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const isPausedRef = useRef<boolean>(false);
  const logContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  const addLog = useCallback(
    (text: string, type: SerialLogMessage["type"] = "stdout") => {
      // Si la recepción está pausada, descartar mensajes regulares del microcontrolador para evitar saturar el DOM
      if (isPausedRef.current && type === "stdout") {
        return;
      }

      const now = new Date();
      const timeStr = now.toTimeString().split(" ")[0] + "." + String(now.getMilliseconds()).padStart(3, "0");
      const newEntry: SerialLogMessage = {
        id: Math.random().toString(36).substring(7),
        timestamp: timeStr,
        text,
        type,
      };

      setLogs((prev) => {
        const next = [...prev, newEntry];
        if (next.length > maxLines) {
          return next.slice(next.length - maxLines);
        }
        return next;
      });
    },
    [maxLines]
  );

  const togglePause = useCallback(() => {
    setIsPaused((prev) => !prev);
  }, []);

  const clearLogs = useCallback(() => {
    setLogs([]);
  }, []);

  const exportLogs = useCallback(() => {
    const content = logs.map((l) => `[${l.timestamp}] [${l.type.toUpperCase()}] ${l.text}`).join("\n");
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `esp32-serial-log-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }, [logs]);

  useEffect(() => {
    if (autoScroll && logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs, autoScroll]);

  return {
    logs,
    addLog,
    clearLogs,
    exportLogs,
    autoScroll,
    setAutoScroll,
    isPaused,
    setIsPaused,
    togglePause,
    logContainerRef,
    monitorState,
    setMonitorState,
  };
}
