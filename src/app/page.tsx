"use client";

import { useState, useEffect, useSyncExternalStore } from "react";
import { Header } from "@/shared/components/header";
import { BrandSignature } from "@/shared/components/brand-signature";
import { DeviceConnectCard, useEspConnection } from "@/features/connection";
import { FlashManagerCard, type FlashFileEntry } from "@/features/flasher";
import { SerialConsole, useSerialMonitor } from "@/features/serial-monitor";
import { OtaCard } from "@/features/ota-update";
import { CloudCompileCard } from "@/features/cloud-compiler";
import { AlertTriangle, Globe } from "lucide-react";

const emptySubscribe = () => () => {};
function getWebSerialSupported(): boolean {
  return typeof navigator !== "undefined" && "serial" in navigator;
}
function getServerSerialSupported(): boolean {
  return true;
}

export default function FlasherLabPage() {
  const isSupportedBrowser = useSyncExternalStore(emptySubscribe, getWebSerialSupported, getServerSerialSupported);
  const [files, setFiles] = useState<FlashFileEntry[]>([]);

  // Monitor serie
  const {
    logs,
    addLog,
    clearLogs,
    exportLogs,
    autoScroll,
    setAutoScroll,
    logContainerRef,
  } = useSerialMonitor();

  // Conexión ESP32 con soporte de Monitor Activo y Hardware Reset
  const {
    state: connState,
    deviceInfo,
    baudRate,
    setBaudRate,
    connect,
    disconnect,
    hardwareReset,
    sendSerialCommand,
    prepareForFlashing,
    resumeAfterFlashing,
    error: connError,
    serialPortRef,
  } = useEspConnection(addLog);

  // Verificación de Web Serial al montar en el cliente
  useEffect(() => {
    if (typeof navigator !== "undefined" && !("serial" in navigator)) {
      addLog(
        "[Advertencia] Tu navegador actual no tiene Web Serial habilitado. Usa Chrome o Edge para flashear.",
        "error"
      );
    } else {
      addLog("[Sistema] Navegador compatible con Web Serial API detectado.", "system");
      addLog("[Sistema] Modo Merged (0x0000) activo por defecto para flasheo seguro.", "system");
    }
  }, [addLog]);

  // Manejo de archivos a flashear
  const handleAddFile = (newFile: FlashFileEntry) => {
    setFiles((prev) => [...prev.filter((f) => f.address !== newFile.address), newFile]);
  };

  const handleRemoveFile = (id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const handleUpdateAddress = (id: string, address: number) => {
    setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, address } : f)));
  };

  return (
    <div className="min-h-screen bg-app-bg text-app-text flex flex-col font-sans transition-colors duration-200">
      <Header />

      <main className="flex-1 p-4 lg:p-8 max-w-7xl mx-auto w-full space-y-6">
        {/* Aviso de navegador si no soporta Web Serial */}
        {!isSupportedBrowser && (
          <div className="p-4 rounded-xl bg-app-orange/15 border border-app-orange/40 text-app-orange flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <p className="font-semibold text-sm">Navegador no compatible con Web Serial</p>
              <p>
                Para flashear directamente por USB desde el navegador sin instalar software, necesitas un navegador
                con soporte para Web Serial como <strong>Google Chrome</strong> o <strong>Microsoft Edge</strong>.
              </p>
            </div>
          </div>
        )}

        {/* Encabezado de sección al estilo microROS Studio */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-app-text">ESP32 Flasher & OTA Lab</h1>
            <p className="mt-1 text-xs text-app-muted">
              Flashea firmwares binarios por Web Serial, compila en la nube y actualiza tu microcontrolador directamente en el navegador.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono text-app-muted">
            <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-app-panel border border-app-grid">
              <Globe className="w-3.5 h-3.5 text-app-cyan" />
              <span>Chromium Native</span>
            </span>
          </div>
        </div>

        {/* Fila 1: Conexión y Flasheo Web Serial */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <DeviceConnectCard
            state={connState}
            deviceInfo={deviceInfo}
            baudRate={baudRate}
            onBaudRateChange={setBaudRate}
            onConnect={connect}
            onDisconnect={disconnect}
            onHardwareReset={hardwareReset}
            error={connError}
          />

          <FlashManagerCard
            isConnected={connState === "connected"}
            getPort={() => serialPortRef.current}
            prepareForFlashing={prepareForFlashing}
            resumeAfterFlashing={resumeAfterFlashing}
            baudRate={baudRate}
            onLog={(msg, type) => addLog(msg, type || "system")}
            files={files}
            onAddFile={handleAddFile}
            onRemoveFile={handleRemoveFile}
            onUpdateAddress={handleUpdateAddress}
            onHardwareReset={hardwareReset}
          />
        </div>

        {/* Fila 2: OTA y Compilador Nube */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <OtaCard onLog={(msg) => addLog(msg, "system")} />

          <CloudCompileCard
            onLoadBinaryToFlasher={handleAddFile}
            onLog={(msg) => addLog(msg, "system")}
          />
        </div>

        {/* Fila 3: Consola y Monitor Serie en Vivo */}
        <div>
          <SerialConsole
            logs={logs}
            onClear={clearLogs}
            onExport={exportLogs}
            autoScroll={autoScroll}
            onToggleAutoScroll={setAutoScroll}
            containerRef={logContainerRef}
            onSendCommand={sendSerialCommand}
          />
        </div>
      </main>

      <footer className="border-t border-app-grid/60 bg-app-panel px-4 lg:px-8 py-3 text-xs text-app-muted font-mono transition-colors duration-200">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <BrandSignature className="h-4 w-auto shrink-0" />
            <span className="text-app-muted/60">/</span>
            <span>microROS Studio Integration Labs</span>
          </div>
          <div className="text-[11px] text-app-muted/70">
            ESP32 Flasher Engine
          </div>
        </div>
      </footer>
    </div>
  );
}
