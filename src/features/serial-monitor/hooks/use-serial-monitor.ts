"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import type { SerialLogMessage, SerialMonitorState } from "../types";

export function useSerialMonitor(maxLines = 1000) {
  const [logs, setLogs] = useState<SerialLogMessage[]>([]);
  const [monitorState, setMonitorState] = useState<SerialMonitorState>("closed");
  const [autoScroll, setAutoScroll] = useState<boolean>(true);
  const logContainerRef = useRef<HTMLDivElement>(null);

  const addLog = useCallback(
    (text: string, type: SerialLogMessage["type"] = "stdout") => {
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
    logContainerRef,
    monitorState,
    setMonitorState,
  };
}
