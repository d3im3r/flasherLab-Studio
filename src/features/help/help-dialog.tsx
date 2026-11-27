"use client";

import { useEffect, useRef, useState } from "react";
import {
  CircleHelp,
  X,
  Usb,
  Wifi,
  Sparkles,
  RotateCcw,
  Terminal,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  Cpu,
  Layers,
  ChevronRight,
  Cloud,
} from "lucide-react";
import { useLanguage } from "@/features/language";

type HelpSection = "overview" | "usb" | "ota" | "catalog" | "compiler" | "reset" | "terminal";

export function HelpDialog({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const { language } = useLanguage();
  const isEs = language === "es";
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [activeSection, setActiveSection] = useState<HelpSection>("overview");

  useEffect(() => {
    const el = dialogRef.current;
    if (!isOpen) {
      if (el?.open) el.close();
      return;
    }
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (el && !el.open) {
      el.showModal();
    }
    return () => {
      document.body.style.overflow = overflow;
      if (el?.open) el.close();
    };
  }, [isOpen]);

  const sections: { id: HelpSection; labelEn: string; labelEs: string; icon: typeof Usb }[] = [
    { id: "overview", labelEn: "Quick Start", labelEs: "Inicio Rápido", icon: Sparkles },
    { id: "usb", labelEn: "USB Flasher", labelEs: "Flasheador USB", icon: Usb },
    { id: "ota", labelEn: "Wireless OTA", labelEs: "OTA Wi-Fi", icon: Wifi },
    { id: "catalog", labelEn: "Firmware Catalog", labelEs: "Catálogo Firmware", icon: Layers },
    { id: "compiler", labelEn: "Online Compiler", labelEs: "Compilador Online", icon: Cloud },
    { id: "reset", labelEn: "Factory Reset", labelEs: "Restaurador NVS", icon: RotateCcw },
    { id: "terminal", labelEn: "Serial Terminal", labelEs: "Terminal Serie", icon: Terminal },
  ];

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="help-dialog-title"
      className="fixed inset-0 z-50 m-auto max-h-[92vh] w-full max-w-4xl border-0 bg-transparent p-4 text-app-text backdrop:bg-black/80 backdrop:backdrop-blur-sm"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {isOpen && (
        <section className="flex max-h-[86vh] w-full flex-col overflow-hidden rounded-2xl border border-app-grid bg-app-card shadow-2xl">
          {/* Header */}
          <header className="flex shrink-0 items-center justify-between border-b border-app-grid px-6 py-4 bg-app-panel">
            <div className="flex items-center gap-3">
              <div className="grid size-9 place-items-center rounded-lg border border-app-cyan/40 bg-app-cyan/10 text-app-cyan">
                <CircleHelp size={20} />
              </div>
              <div>
                <h2 id="help-dialog-title" className="text-base font-semibold text-app-text">
                  {isEs ? "Guía de Usuario y Documentación" : "User Guide & Documentation"}
                </h2>
                <p className="text-xs text-app-muted">
                  flasherLab Studio · {isEs ? "Manual operativo completo" : "Complete operational reference manual"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={isEs ? "Cerrar ayuda" : "Close help"}
              className="size-8 rounded-lg border border-app-grid bg-app-panel hover:bg-app-bg flex items-center justify-center text-app-muted hover:text-app-text transition cursor-pointer"
            >
              <X size={18} />
            </button>
          </header>

          {/* Navigation Bar / Tabs */}
          <div className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-app-grid bg-app-panel-subtle px-4 py-2.5 scrollbar-thin">
            {sections.map((sec) => {
              const Icon = sec.icon;
              const isActive = activeSection === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveSection(sec.id)}
                  className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                    isActive
                      ? "bg-app-cyan/15 text-app-cyan border border-app-cyan/40 shadow-sm font-semibold"
                      : "text-app-muted hover:bg-app-panel hover:text-app-text border border-transparent"
                  }`}
                >
                  <Icon size={14} className={isActive ? "text-app-cyan" : "text-app-muted"} />
                  <span>{isEs ? sec.labelEs : sec.labelEn}</span>
                </button>
              );
            })}
          </div>

          {/* Main Content Area */}
          <div className="flex-1 overflow-y-auto p-6 text-xs text-app-text space-y-6 bg-app-bg">
            {/* OVERVIEW SECTION */}
            {activeSection === "overview" && (
              <div className="space-y-5 animate-fadeIn">
                <div className="rounded-xl border border-app-cyan/30 bg-app-cyan/10 p-4">
                  <div className="flex items-center gap-2 font-semibold text-app-cyan text-sm mb-1.5">
                    <Cpu size={18} />
                    <span>{isEs ? "¿Qué es flasherLab Studio?" : "What is flasherLab Studio?"}</span>
                  </div>
                  <p className="text-app-text/90 leading-relaxed">
                    {isEs
                      ? "flasherLab Studio es un entorno web profesional Zero-Install para programar, actualizar y diagnosticar microcontroladores ESP32 (incluyendo ESP32 original, S2, S3, C3, C6 y módulos CYD). Funciona 100% en el navegador utilizando la Web Serial API y conexiones Wi-Fi OTA, sin necesidad de instalar Python, drivers complicados ni entornos pesados."
                      : "flasherLab Studio is a professional Zero-Install web workstation for flashing, updating, and diagnosing ESP32 microcontrollers (including ESP32 standard, S2, S3, C3, C6, and CYD boards). It runs 100% in your browser using the native Web Serial API and Wi-Fi OTA connections, eliminating the need for Python, complex drivers, or heavy IDEs."}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-app-grid bg-app-panel p-4 space-y-2">
                    <h3 className="font-semibold text-app-text flex items-center gap-2">
                      <CheckCircle2 size={16} className="text-emerald-400" />
                      {isEs ? "Requisitos de Hardware" : "Hardware Requirements"}
                    </h3>
                    <ul className="list-disc list-inside text-app-muted space-y-1">
                      <li>{isEs ? "Placa ESP32, ESP32-S3 o ESP32-C3." : "ESP32, ESP32-S3, or ESP32-C3 board."}</li>
                      <li>{isEs ? "Cable USB con líneas de datos (no solo carga)." : "USB cable with data lines (not power-only)."}</li>
                      <li>{isEs ? "Conexión a puerto USB directo recomendada." : "Direct USB port connection recommended."}</li>
                    </ul>
                  </div>

                  <div className="rounded-xl border border-app-grid bg-app-panel p-4 space-y-2">
                    <h3 className="font-semibold text-app-text flex items-center gap-2">
                      <CheckCircle2 size={16} className="text-emerald-400" />
                      {isEs ? "Navegadores Compatibles" : "Compatible Browsers"}
                    </h3>
                    <ul className="list-disc list-inside text-app-muted space-y-1">
                      <li>Google Chrome 89+ (Desktop / Android)</li>
                      <li>Microsoft Edge 89+</li>
                      <li>Opera 75+ / Brave Browser</li>
                      <li className="text-app-red">{isEs ? "Firefox/Safari no soportan Web Serial API." : "Firefox/Safari do not support Web Serial API."}</li>
                    </ul>
                  </div>
                </div>

                <div className="rounded-xl border border-app-grid bg-app-panel p-4 space-y-3">
                  <h3 className="font-semibold text-app-text">
                    {isEs ? "Flujo de Trabajo Recomendado" : "Recommended Workflow"}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
                    <div className="p-3 rounded-lg bg-app-bg border border-app-grid/60">
                      <div className="font-mono text-app-cyan font-bold text-sm mb-1">1. {isEs ? "Conectar" : "Connect"}</div>
                      <p className="text-app-muted text-[11px]">{isEs ? "Enlaza tu ESP32 vía USB en la Tarjeta 1." : "Link your ESP32 via USB in Card 1."}</p>
                    </div>
                    <div className="p-3 rounded-lg bg-app-bg border border-app-grid/60">
                      <div className="font-mono text-app-cyan font-bold text-sm mb-1">2. {isEs ? "Cargar" : "Load"}</div>
                      <p className="text-app-muted text-[11px]">{isEs ? "Selecciona un firmware del Catálogo o sube tu .bin." : "Select a firmware from Catalog or upload .bin."}</p>
                    </div>
                    <div className="p-3 rounded-lg bg-app-bg border border-app-grid/60">
                      <div className="font-mono text-app-cyan font-bold text-sm mb-1">3. {isEs ? "Flashear" : "Flash"}</div>
                      <p className="text-app-muted text-[11px]">{isEs ? "Graba por USB o actualiza inalámbricamente por OTA." : "Flash via USB or update wirelessly via OTA."}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* USB FLASHER SECTION */}
            {activeSection === "usb" && (
              <div className="space-y-4 animate-fadeIn">
                <div className="rounded-xl border border-app-grid bg-app-panel p-4 space-y-3">
                  <h3 className="font-semibold text-app-text text-sm flex items-center gap-2">
                    <Usb size={16} className="text-app-cyan" />
                    {isEs ? "Paso a Paso: Flasheo Serial USB (Tarjetas 1 y 2)" : "Step-by-Step: Serial USB Flashing (Cards 1 & 2)"}
                  </h3>
                  <ol className="list-decimal list-inside space-y-2 text-app-muted leading-relaxed">
                    <li>
                      <strong className="text-app-text">{isEs ? "Seleccionar velocidad de baudrate:" : "Select baudrate speed:"}</strong>{" "}
                      {isEs
                        ? "115200 baudios (estándar seguro), 460800 (recomendado por esptool) o 921600 (ultrarrápido)."
                        : "115200 baud (safe standard), 460800 (recommended by esptool), or 921600 (ultra-fast)."}
                    </li>
                    <li>
                      <strong className="text-app-text">{isEs ? "Conectar el microcontrolador:" : "Connect the microcontroller:"}</strong>{" "}
                      {isEs
                        ? "Pulsa 'Conectar ESP32 (Web Serial)' y selecciona el puerto en la ventana del navegador."
                        : "Click 'Connect ESP32 (Web Serial)' and select your COM/tty port in the native browser prompt."}
                    </li>
                    <li>
                      <strong className="text-app-text">{isEs ? "Cargar binarios:" : "Load binaries:"}</strong>{" "}
                      {isEs
                        ? "En la Tarjeta 2, sube tu archivo .bin e indica el offset de memoria (por defecto 0x0000 para firmwares merged completos, o 0x10000 para app)."
                        : "In Card 2, upload your .bin file and set the memory offset (defaults to 0x0000 for merged firmwares, or 0x10000 for standard app partitions)."}
                    </li>
                    <li>
                      <strong className="text-app-text">{isEs ? "Ejecutar grabación:" : "Execute flashing:"}</strong>{" "}
                      {isEs
                        ? "Pulsa 'Flashear Binarios Seleccionados'. Podrás seguir la barra de progreso porcentual y los logs en tiempo real."
                        : "Click 'Flash Selected Binaries'. Monitor the real-time progress bar and serial verification logs."}
                    </li>
                  </ol>
                </div>

                <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 flex items-start gap-3">
                  <AlertTriangle size={18} className="text-amber-500 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <span className="font-semibold text-amber-500 text-xs">
                      {isEs ? "Consejo de Modo Bootloader" : "Bootloader Sync Tip"}
                    </span>
                    <p className="text-app-muted text-[11px] leading-relaxed">
                      {isEs
                        ? "Si tu placa no entra en modo bootloader automáticamente (muestra error de sincronización), mantén pulsado el botón físico BOOT (GPIO 0) en la placa mientras haces clic en Conectar, y suéltalo una vez conecte."
                        : "If your board fails to auto-synchronize with the ROM bootloader, hold down the physical BOOT button (GPIO 0) on your board while clicking Connect, then release it once handshake completes."}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* WIRELESS OTA SECTION */}
            {activeSection === "ota" && (
              <div className="space-y-4 animate-fadeIn">
                <div className="rounded-xl border border-app-grid bg-app-panel p-4 space-y-3">
                  <h3 className="font-semibold text-app-text text-sm flex items-center gap-2">
                    <Wifi size={16} className="text-app-cyan" />
                    {isEs ? "Actualización Inalámbrica OTA (Tarjeta 3)" : "Wireless OTA Updates (Card 3)"}
                  </h3>
                  <p className="text-app-muted leading-relaxed">
                    {isEs
                      ? "La tecnología OTA (Over-The-Air) permite actualizar el firmware de tus dispositivos desplegados en campo a través de la red Wi-Fi local sin desconectar sensores, motores ni cables."
                      : "Over-The-Air (OTA) updates allow you to upload new firmwares to deployed robots and devices across your local Wi-Fi network without unplugging cables or sensors."}
                  </p>
                  <ol className="list-decimal list-inside space-y-2 text-app-muted leading-relaxed">
                    <li>
                      <strong className="text-app-text">{isEs ? "Dirección IP / Hostname:" : "IP Address / Hostname:"}</strong>{" "}
                      {isEs
                        ? "Ingresa la IP local del ESP32 o la IP del portal cautivo (ej: 192.168.4.1 o 192.168.1.150)."
                        : "Enter the local ESP32 IP or captive portal address (e.g. 192.168.4.1 or 192.168.1.150)."}
                    </li>
                    <li>
                      <strong className="text-app-text">{isEs ? "Endpoint de actualización:" : "Update Endpoint:"}</strong>{" "}
                      {isEs
                        ? "Por defecto /update (compatible con WebServer y ElegantOTA)."
                        : "Defaults to /update (compatible with ESP32 WebServer, AsyncWebServer, and ElegantOTA)."}
                    </li>
                    <li>
                      <strong className="text-app-text">{isEs ? "Subir binario compilado:" : "Upload compiled binary:"}</strong>{" "}
                      {isEs
                        ? "Arrastra o selecciona el archivo .bin de la aplicación y pulsa 'Iniciar Actualización OTA (Wi-Fi)'."
                        : "Drag and drop or browse for your compiled .bin file and click 'Start Wireless OTA Update'."}
                    </li>
                  </ol>
                </div>

                <div className="rounded-xl border border-app-cyan/30 bg-app-cyan/10 p-4 flex items-start gap-3">
                  <Lightbulb size={18} className="text-app-cyan shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <span className="font-semibold text-app-cyan text-xs">
                      {isEs ? "Soporte Proxy CORS Integrado" : "Built-in CORS Proxy Support"}
                    </span>
                    <p className="text-app-text/90 text-[11px] leading-relaxed">
                      {isEs
                        ? "Si el firmware de tu ESP32 no tiene cabeceras CORS habilitadas en su servidor web local, flasherLab Studio enruta automáticamente la petición mediante un proxy interno transparente para garantizar el envío exitoso."
                        : "If your ESP32 web firmware lacks permissive CORS headers, flasherLab Studio automatically routes the payload through a transparent internal proxy to ensure flawless delivery."}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* FIRMWARE CATALOG SECTION */}
            {activeSection === "catalog" && (
              <div className="space-y-4 animate-fadeIn">
                <div className="rounded-xl border border-app-grid bg-app-panel p-4 space-y-3">
                  <h3 className="font-semibold text-app-text text-sm flex items-center gap-2">
                    <Layers size={16} className="text-app-cyan" />
                    {isEs ? "Catálogo Zero-Install & Plantillas (Tarjeta 4)" : "Zero-Install Catalog & Templates (Card 4)"}
                  </h3>
                  <p className="text-app-muted leading-relaxed">
                    {isEs
                      ? "El catálogo incluye firmwares precompilados y probados en hardware listos para programar con 1 clic sin compilar en local:"
                      : "The catalog features battle-tested, precompiled binaries ready to flash in 1 click without local toolchains:"}
                  </p>
                  <div className="space-y-2.5">
                    <div className="p-3 rounded-lg bg-app-panel border border-app-grid">
                      <div className="font-semibold text-app-cyan text-xs">micro-ROS Humble Node + flasherLab-Setup</div>
                      <p className="text-app-muted text-[11px] mt-0.5">
                        {isEs
                          ? "Nodo publicador/suscriptor para ROS 2 Humble con portal cautivo Wi-Fi (SSID: flasherLab-Setup, IP: 192.168.4.1), configuración de IP de Agente en memoria NVS y servidor OTA integrado."
                          : "Production ROS 2 Humble publisher/subscriber node with Wi-Fi captive portal (SSID: flasherLab-Setup, IP: 192.168.4.1), permanent NVS Agent IP storage, and built-in OTA update server."}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-app-panel border border-app-grid">
                      <div className="font-semibold text-app-cyan text-xs">IoT & Control Autónomo</div>
                      <p className="text-app-muted text-[11px] mt-0.5">
                        {isEs
                          ? "Firmware de control robótico autónomo con servidor web embebido y telemetría de pines GPIO en tiempo real."
                          : "Autonomous robotics controller firmware with embedded web dashboard and real-time GPIO telemetry."}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-app-panel border border-app-grid">
                      <div className="font-semibold text-app-cyan text-xs">Escáner Diagnóstico I2C / SPI & Blink Universal</div>
                      <p className="text-app-muted text-[11px] mt-0.5">
                        {isEs
                          ? "Escanea todas las direcciones del bus I2C (0x01 a 0x7F) para detectar pantallas OLED (SSD1306), IMUs (MPU6050, CST816S, BME280) y hace parpadear el LED de estado."
                          : "Scans all 127 I2C bus addresses to identify attached displays, IMUs, touch chips, and runs status blink routines."}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ONLINE COMPILER SECTION */}
            {activeSection === "compiler" && (
              <div className="space-y-4 animate-fadeIn">
                <div className="rounded-xl border border-app-grid bg-app-panel p-4 space-y-3">
                  <h3 className="font-semibold text-app-text text-sm flex items-center gap-2">
                    <Cloud size={16} className="text-app-orange" />
                    {isEs
                      ? "Compilador Online con GitHub Actions (Tarjeta 5)"
                      : "Online Cloud Compiler with GitHub Actions (Card 5)"}
                  </h3>
                  <p className="text-app-muted leading-relaxed">
                    {isEs
                      ? "Permite escribir o modificar código fuente y configuraciones de PlatformIO para compilar firmwares en runners remotos de GitHub sin instalar nada en tu ordenador:"
                      : "Enables writing and modifying source code and PlatformIO configurations to build firmwares in remote GitHub runners without local toolchains:"}
                  </p>
                  <div className="space-y-2.5">
                    <div className="p-3 rounded-lg bg-app-panel border border-app-grid">
                      <div className="font-semibold text-app-orange text-xs">
                        {isEs ? "Dos Arquitecturas de Template:" : "Two Architecture Templates:"}
                      </div>
                      <p className="text-app-muted text-[11px] mt-0.5 leading-relaxed">
                        {isEs
                          ? "1. micro-ROS & OTA: Nodo ROS 2 Humble con transporte Wi-Fi, portal cautivo flasherLab-Setup y servidor /update. 2. General ESP32 & OTA: Proyecto Arduino clásico con Wi-Fi y servidor OTA /update integrado para actualizaciones inalámbricas sin ROS."
                          : "1. micro-ROS & OTA: Full ROS 2 Humble node with Wi-Fi transports, flasherLab-Setup captive portal, and /update server. 2. General ESP32 & OTA: Clean Arduino project with built-in Wi-Fi and Web OTA /update server for wireless updates without ROS."}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-app-panel border border-app-grid">
                      <div className="font-semibold text-app-cyan text-xs">
                        {isEs ? "Edición Dual: main.cpp y platformio.ini" : "Dual Editing: main.cpp and platformio.ini"}
                      </div>
                      <p className="text-app-muted text-[11px] mt-0.5 leading-relaxed">
                        {isEs
                          ? "Cambia entre pestañas para ajustar tu lógica C++ o tus flags de compilación y librerías. Al cambiar de placa, la directiva board = ... se sincroniza automáticamente."
                          : "Switch tabs to adjust your C++ logic or build flags and library dependencies. Changing the target board automatically updates the board = ... directive."}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-app-panel border border-app-grid">
                      <div className="font-semibold text-app-green text-xs">
                        {isEs ? "Despliegue Inmediato 1-Clic" : "Immediate 1-Click Deployment"}
                      </div>
                      <p className="text-app-muted text-[11px] mt-0.5 leading-relaxed">
                        {isEs
                          ? "Una vez finalizada la compilación, genera la imagen unificada 0x0000 (Merged) para enviarla directo al Flasheador USB o el firmware.bin puro para el Actualizador OTA Wi-Fi."
                          : "Upon build completion, generates the unified 0x0000 Merged image to load straight into the USB Flasher or pure firmware.bin for the Wireless OTA Updater."}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* FACTORY RESET & RESCUE SECTION */}
            {activeSection === "reset" && (
              <div className="space-y-4 animate-fadeIn">
                <div className="rounded-xl border border-app-grid bg-app-panel p-4 space-y-3">
                  <h3 className="font-semibold text-app-text text-sm flex items-center gap-2">
                    <RotateCcw size={16} className="text-app-cyan" />
                    {isEs ? "Restaurador NVS & Rescate de Microcontroladores (Tarjeta 5)" : "NVS Restorer & Microcontroller Rescue (Card 5)"}
                  </h3>
                  <p className="text-app-muted leading-relaxed">
                    {isEs
                      ? "¿Cuándo debes utilizar el Restaurador de Fábrica?"
                      : "When should you use the Factory Reset tool?"}
                  </p>
                  <ul className="list-disc list-inside text-app-muted space-y-1">
                    <li>{isEs ? "El ESP32 está atrapado en un bucle continuo de reinicios (bootloop)." : "The ESP32 is trapped in a continuous reboot cycle (bootloop)."}</li>
                    <li>{isEs ? "Olvidaste las credenciales Wi-Fi o la IP del agente micro-ROS guardadas en NVS." : "You changed Wi-Fi networks or forgot the NVS captive portal credentials."}</li>
                    <li>{isEs ? "La memoria Flash contiene particiones corruptas o datos binarios inconsistentes." : "The SPI flash contains corrupted partition tables or inconsistent binary data."}</li>
                  </ul>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <div className="p-3 rounded-lg border border-app-red/40 bg-app-red/5">
                      <strong className="text-app-red block text-xs mb-1">
                        {isEs ? "Opción A: Borrado Físico ROM" : "Option A: Physical ROM Erase"}
                      </strong>
                      <p className="text-app-muted text-[11px]">
                        {isEs
                          ? "Formatea toda la memoria Flash a 0xFF vía el comando esptool erase_flash. Elimina todo el código y restaura la placa a estado de fábrica virgen."
                          : "Wipes the entire SPI flash memory to 0xFF using the esptool erase_flash command. Restores the chip to brand-new factory state."}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg border border-app-cyan/40 bg-app-cyan/5">
                      <strong className="text-app-cyan block text-xs mb-1">
                        {isEs ? "Opción B: Firmware Limpiador NVS" : "Option B: NVS Cleaner Firmware"}
                      </strong>
                      <p className="text-app-muted text-[11px]">
                        {isEs
                          ? "Carga un firmware ligero que borra únicamente el namespace de preferencias Wi-Fi y NVS, conservando las particiones intactas."
                          : "Flashes a lightweight utility binary that resets NVS preferences and Wi-Fi credentials while preserving standard partitions."}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SERIAL TERMINAL SECTION */}
            {activeSection === "terminal" && (
              <div className="space-y-4 animate-fadeIn">
                <div className="rounded-xl border border-app-grid bg-app-panel p-4 space-y-3">
                  <h3 className="font-semibold text-app-text text-sm flex items-center gap-2">
                    <Terminal size={16} className="text-app-cyan" />
                    {isEs ? "Terminal Serie, Monitor y Atajos" : "Serial Terminal, Monitor & Shortcuts"}
                  </h3>
                  <p className="text-app-muted leading-relaxed">
                    {isEs
                      ? "La consola dockeada inferior captura en tiempo real los mensajes UART emitidos por el microcontrolador a través del puerto USB serie:"
                      : "The docked bottom console captures real-time UART serial messages streamed from your microcontroller over USB:"}
                  </p>
                  <ul className="list-disc list-inside text-app-muted space-y-1.5">
                    <li>
                      <strong className="text-app-text">{isEs ? "Auto-scroll:" : "Auto-scroll:"}</strong>{" "}
                      {isEs ? "Mantiene la vista fija en las últimas líneas entrantes." : "Keeps focus locked on the newest incoming log lines."}
                    </li>
                    <li>
                      <strong className="text-app-text">{isEs ? "Descargar logs:" : "Download logs:"}</strong>{" "}
                      {isEs ? "Exporta la sesión actual en un archivo de texto .txt fechado." : "Exports your active logging session into a timestamped .txt file."}
                    </li>
                    <li>
                      <strong className="text-app-text">{isEs ? "Envío de Comandos:" : "Send Commands:"}</strong>{" "}
                      {isEs ? "Envía comandos de texto interactivos terminados en CR+LF al ESP32." : "Sends interactive ASCII commands (CR+LF) to the ESP32 firmware."}
                    </li>
                  </ul>
                </div>

                <div className="rounded-xl border border-app-cyan/30 bg-app-cyan/10 p-4 space-y-1">
                  <div className="flex items-center gap-2 font-semibold text-app-cyan text-xs">
                    <Lightbulb size={16} />
                    <span>{isEs ? "Atajo Especial / Easter Egg" : "Special Shortcut / Easter Egg"}</span>
                  </div>
                  <p className="text-app-text/90 text-[11px] leading-relaxed">
                    {isEs
                      ? "Presiona el atajo de teclado Ctrl + Shift + A (o navega a la pestaña 'Panel Completo') para activar la vista Todo-en-Uno, permitiéndote interactuar con todas las tarjetas simultáneamente en una sola pantalla panorámica."
                      : "Press the keyboard shortcut Ctrl + Shift + A (or switch to the 'All-in-One' tab) to activate the panoramic view, enabling simultaneous interaction across all 5 cards on one screen."}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <footer className="flex shrink-0 items-center justify-between border-t border-app-grid bg-app-panel px-6 py-3">
            <span className="text-[11px] font-mono text-app-muted">
              flasherLab Studio v0.2.0-beta · microROS Studio Integration
            </span>
            <button
              type="button"
              onClick={onClose}
              className="h-8 px-4 rounded-lg bg-app-cyan hover:bg-app-cyan/90 text-black font-semibold text-xs transition cursor-pointer"
            >
              {isEs ? "Entendido" : "Got it"}
            </button>
          </footer>
        </section>
      )}
    </dialog>
  );
}
