"use client";

import { useState, useEffect, useSyncExternalStore } from "react";
import { Header } from "@/shared/components/header";
import { BrandSignature } from "@/shared/components/brand-signature";
import { DeviceConnectCard, useEspConnection } from "@/features/connection";
import { FlashManagerCard, type FlashFileEntry } from "@/features/flasher";
import { SerialConsole, useSerialMonitor } from "@/features/serial-monitor";
import { OtaCard } from "@/features/ota-update";
import { FirmwareCatalogCard } from "@/features/firmware-catalog";
import { FactoryResetCard } from "@/features/factory-reset";
import { CloudCompileCard } from "@/features/cloud-compiler";
import { AppSidebar, type AppNavTab } from "@/shared/components/app-sidebar";
import { useLanguage } from "@/features/language";
import { ProtectedStudio, type AuthUser } from "@/features/auth";
import { AlertTriangle, Globe, Terminal, Sparkles, Usb, Wifi, RotateCcw, LayoutGrid, Cloud } from "lucide-react";

const emptySubscribe = () => () => {};
function getWebSerialSupported(): boolean {
  return typeof navigator !== "undefined" && "serial" in navigator;
}
function getServerSerialSupported(): boolean {
  return true;
}

export default function FlasherLabPage() {
  return (
    <ProtectedStudio>
      {({ user, signOutUser }) => (
        <FlasherLabContent user={user} onSignOut={signOutUser} />
      )}
    </ProtectedStudio>
  );
}

function FlasherLabContent({
  user,
  onSignOut,
}: {
  user: AuthUser;
  onSignOut: () => void;
}) {
  const { translate } = useLanguage();
  const isSupportedBrowser = useSyncExternalStore(emptySubscribe, getWebSerialSupported, getServerSerialSupported);
  const [files, setFiles] = useState<FlashFileEntry[]>([]);
  const [otaFile, setOtaFile] = useState<File | null>(null);
  const [activeTab, setActiveTab] = useState<AppNavTab>("flasher");
  const [terminalOpen, setTerminalOpen] = useState(true);

  // Sincronización bidireccional con el hash de la URL (#flasher, #ota, #catalog, #reset, #all)
  useEffect(() => {
    if (typeof window !== "undefined") {
      const getTabFromHash = () => {
        const hash = window.location.hash.replace("#", "") as AppNavTab;
        if (["flasher", "ota", "catalog", "compiler", "reset", "all"].includes(hash)) {
          setActiveTab(hash);
        }
      };

      getTabFromHash();
      window.addEventListener("hashchange", getTabFromHash);
      return () => window.removeEventListener("hashchange", getTabFromHash);
    }
  }, []);

  const handleTabChange = (tab: AppNavTab) => {
    setActiveTab(tab);
    if (typeof window !== "undefined" && window.location.hash.replace("#", "") !== tab) {
      window.location.hash = tab;
    }
  };

  // Monitor serie
  const {
    logs,
    addLog,
    clearLogs,
    exportLogs,
    autoScroll,
    setAutoScroll,
    isPaused,
    togglePause,
    logContainerRef,
  } = useSerialMonitor();

  // Conexión ESP32 con soporte de Monitor Activo y Hardware Reset
  const {
    state: connState,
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
    error: connError,
    clearError: clearConnError,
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

  // Atajo Secreto Easter Egg: Ctrl + Shift + X para alternar el Modo Todo-en-Uno
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isEasterEgg =
        ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === "x" || e.key === "X")) ||
        (e.altKey && e.shiftKey && (e.key === "x" || e.key === "X"));

      if (isEasterEgg) {
        const target = e.target as HTMLElement | null;
        if (
          target &&
          (target.tagName === "INPUT" ||
            target.tagName === "TEXTAREA" ||
            target.isContentEditable)
        ) {
          return;
        }
        e.preventDefault();
        setActiveTab((prev) => (prev === "all" ? "flasher" : "all"));
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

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
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-app-bg text-app-text flex flex-col font-sans transition-colors duration-200">
      <Header user={user} onSignOut={onSignOut} />

      {/* Contenedor Principal: Sidebar Aside + Área de Contenido */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Barra Lateral Aside */}
        <AppSidebar
          activeTab={activeTab}
          onTabChange={handleTabChange}
          deviceConnected={connState === "connected"}
          flasherFilesCount={files.length}
          otaFileLoaded={otaFile !== null}
          terminalOpen={terminalOpen}
          onToggleTerminal={() => setTerminalOpen((prev) => !prev)}
          logCount={logs.length}
        />

        {/* Área de Trabajo con Scroll Controlado (Sin scroll infinito) */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6 flex flex-col space-y-6">
          <div className="space-y-6 max-w-[1536px] mx-auto w-full">
            {/* Aviso de navegador si no soporta Web Serial */}
            {!isSupportedBrowser && (
              <div className="p-4 rounded-xl bg-app-orange/15 border border-app-orange/40 text-app-orange flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <p className="font-semibold text-sm">{translate("Browser not compatible with Web Serial")}</p>
                  <p>
                    {translate("To flash directly via USB from the browser without installing software, you need a browser supporting Web Serial like Google Chrome or Microsoft Edge.")}
                  </p>
                </div>
              </div>
            )}

            {/* Barra de Título del Módulo Activo */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-app-grid/50">
              <div className="flex items-center gap-3">
                {activeTab === "flasher" && <Usb className="w-5 h-5 text-app-cyan" />}
                {activeTab === "ota" && <Wifi className="w-5 h-5 text-app-green" />}
                {activeTab === "catalog" && <Sparkles className="w-5 h-5 text-app-orange" />}
                {activeTab === "compiler" && <Cloud className="w-5 h-5 text-app-orange" />}
                {activeTab === "reset" && <RotateCcw className="w-5 h-5 text-app-red" />}
                {activeTab === "all" && <LayoutGrid className="w-5 h-5 text-app-cyan" />}

                <div>
                  <h1 className="text-base sm:text-lg font-bold tracking-tight text-app-text">
                    {activeTab === "flasher" && translate("Web Serial USB Flasher")}
                    {activeTab === "ota" && translate("Wireless OTA Updates")}
                    {activeTab === "catalog" && translate("Firmware Generator & Catalog")}
                    {activeTab === "compiler" && translate("Online Cloud Compiler")}
                    {activeTab === "reset" && translate("NVS Cleaner & Factory Reset")}
                    {activeTab === "all" && translate("All-in-One Panel (Full View)")}
                  </h1>
                  <p className="text-xs text-app-muted">
                    {activeTab === "flasher" && translate("Direct USB link, baudrate sync and flashing with esptool-js.")}
                    {activeTab === "ota" && translate("Update your ESP32 firmware over Wi-Fi without cables or disconnects.")}
                    {activeTab === "catalog" && translate("Precompiled firmwares ready for Denky32, ESP32-S3 Touch LCD and more.")}
                    {activeTab === "compiler" && translate("Edit main.cpp & platformio.ini and build firmwares online with GitHub Actions.")}
                    {activeTab === "reset" && translate("Format entire flash memory or clean NVS partitions for board rescue.")}
                    {activeTab === "all" && translate("Expanded view with all interactive modules on screen.")}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs font-mono">
                {activeTab === "all" && (
                  <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-app-orange/15 border border-app-orange/40 text-app-orange text-xs font-mono">
                    <span>{translate("Easter Egg Active")}</span>
                    <button
                      type="button"
                      onClick={() => setActiveTab("flasher")}
                      className="underline font-bold cursor-pointer hover:text-app-text"
                    >
                      ({translate("Back to Modules")})
                    </button>
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => setTerminalOpen((prev) => !prev)}
                  className={`px-3 py-1.5 rounded-lg border transition cursor-pointer flex items-center gap-2 text-xs ${
                    terminalOpen
                      ? "bg-app-cyan/15 text-app-cyan border-app-cyan/40 font-semibold"
                      : "bg-app-panel text-app-muted border-app-grid hover:border-app-cyan/40"
                  }`}
                  title={translate("Open / Hide Serial Monitor")}
                >
                  <Terminal className="w-4 h-4" />
                  <span>{translate("Terminal")} ({logs.length})</span>
                </button>
              </div>
            </div>

            {/* Módulo 1: Flasheador USB (Tarjetas 1 y 2 en ancho completo) */}
            {(activeTab === "flasher" || activeTab === "all") && (
              <div className="space-y-6 w-full animate-fadeIn">
                <DeviceConnectCard
                  state={connState}
                  deviceInfo={deviceInfo}
                  baudRate={baudRate}
                  onBaudRateChange={setBaudRate}
                  onConnect={connect}
                  onDisconnect={disconnect}
                  onHardwareReset={hardwareReset}
                  error={connError}
                  onClearError={clearConnError}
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
            )}

            {/* Módulo 2: Actualizador OTA (Tarjeta 3 en ancho completo) */}
            {activeTab === "ota" && (
              <div className="w-full animate-fadeIn">
                <OtaCard
                  onLog={(msg) => addLog(msg, "system")}
                  selectedFile={otaFile}
                  onFileChange={setOtaFile}
                />
              </div>
            )}

            {/* Módulo 3: Catálogo Zero-Install (Tarjeta 4 en ancho completo) */}
            {activeTab === "catalog" && (
              <div className="w-full animate-fadeIn">
                <FirmwareCatalogCard
                  onLoadBinaryToFlasher={handleAddFile}
                  onLoadBinaryToOta={setOtaFile}
                  onLog={(msg) => addLog(msg, "system")}
                />
              </div>
            )}

            {/* Módulo 4: Compilador Online (GitHub Actions + PlatformIO) */}
            {activeTab === "compiler" && (
              <div className="w-full animate-fadeIn">
                <CloudCompileCard
                  onLoadBinaryToFlasher={handleAddFile}
                  onLoadBinaryToOta={setOtaFile}
                  onLog={(msg, type) => addLog(msg, type || "system")}
                />
              </div>
            )}

            {/* Módulo 5: Restaurador NVS (Tarjeta 5 en ancho completo) */}
            {activeTab === "reset" && (
              <div className="w-full animate-fadeIn">
                <FactoryResetCard
                  isConnected={connState === "connected"}
                  getPort={() => serialPortRef.current}
                  prepareForFlashing={prepareForFlashing}
                  resumeAfterFlashing={resumeAfterFlashing}
                  baudRate={baudRate}
                  onLoadBinaryToFlasher={handleAddFile}
                  onLog={(msg, type) => addLog(msg, type || "system")}
                  onHardwareReset={hardwareReset}
                />
              </div>
            )}

            {/* Si está en modo Easter Egg "all", muestra las demás tarjetas en orden y ancho completo */}
            {activeTab === "all" && (
              <div className="space-y-6 w-full animate-fadeIn">
                <OtaCard
                  onLog={(msg) => addLog(msg, "system")}
                  selectedFile={otaFile}
                  onFileChange={setOtaFile}
                />

                <FirmwareCatalogCard
                  onLoadBinaryToFlasher={handleAddFile}
                  onLoadBinaryToOta={setOtaFile}
                  onLog={(msg) => addLog(msg, "system")}
                />

                <CloudCompileCard
                  onLoadBinaryToFlasher={handleAddFile}
                  onLoadBinaryToOta={setOtaFile}
                  onLog={(msg, type) => addLog(msg, type || "system")}
                />

                <FactoryResetCard
                  isConnected={connState === "connected"}
                  getPort={() => serialPortRef.current}
                  prepareForFlashing={prepareForFlashing}
                  resumeAfterFlashing={resumeAfterFlashing}
                  baudRate={baudRate}
                  onLoadBinaryToFlasher={handleAddFile}
                  onLog={(msg, type) => addLog(msg, type || "system")}
                  onHardwareReset={hardwareReset}
                />
              </div>
            )}
          </div>

          {/* Consola Terminal Serie Dockeada (Colapsable) */}
          {terminalOpen && (
            <div className="max-w-[1536px] mx-auto w-full pt-4 animate-fadeIn">
              <SerialConsole
                logs={logs}
                onClear={clearLogs}
                onExport={exportLogs}
                autoScroll={autoScroll}
                onToggleAutoScroll={setAutoScroll}
                containerRef={logContainerRef}
                onSendCommand={sendSerialCommand}
                baudRate={baudRate}
                onBaudRateChange={changeBaudRate}
                isPaused={isPaused}
                onTogglePause={togglePause}
                isConnected={connState === "connected"}
              />
            </div>
          )}
        </main>
      </div>

      <footer className="border-t border-app-grid/60 bg-app-panel px-4 lg:px-8 py-3 text-xs text-app-muted font-mono transition-colors duration-200">
        <div className="max-w-[1536px] mx-auto flex flex-wrap items-center justify-between gap-3">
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
