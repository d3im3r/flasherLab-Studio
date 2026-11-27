"use client";

import { useState, useMemo } from "react";
import {
  Sparkles,
  Cpu,
  Bot,
  Zap,
  Monitor,
  CheckCircle2,
  Code2,
  Download,
  Copy,
  Check,
  X,
  Wifi,
  HardDrive,
  Layers,
  Radio,
  Usb,
  ArrowRight,
  ShieldCheck,
  ExternalLink,
} from "lucide-react";
import type { FlashFileEntry } from "@/features/flasher/types";
import { BOARDS, CATEGORIES, FIRMWARE_CATALOG } from "../catalog-data";
import { BoardTargetId, FirmwareCategory, FirmwareItem } from "../types";
import { loadFirmwareBinary, loadOtaFirmwareFile } from "../utils/binary-loader";
import { useLanguage } from "@/features/language";

interface FirmwareCatalogCardProps {
  onLoadBinaryToFlasher: (file: FlashFileEntry) => void;
  onLoadBinaryToOta?: (file: File) => void;
  onLog: (msg: string) => void;
}

export function FirmwareCatalogCard({
  onLoadBinaryToFlasher,
  onLoadBinaryToOta,
  onLog,
}: FirmwareCatalogCardProps) {
  const { translate } = useLanguage();
  const [selectedBoardId, setSelectedBoardId] =
    useState<BoardTargetId>("denky32");
  const [selectedCategory, setSelectedCategory] =
    useState<FirmwareCategory>("microros");
  const [loadingAction, setLoadingAction] = useState<{
    id: string;
    target: "usb" | "ota";
  } | null>(null);
  const [loadedUsbItemId, setLoadedUsbItemId] = useState<string | null>(null);
  const [loadedOtaItemId, setLoadedOtaItemId] = useState<string | null>(null);
  const [previewItem, setPreviewItem] = useState<FirmwareItem | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Información de la placa actualmente seleccionada
  const currentBoard = useMemo(() => {
    return BOARDS.find((b) => b.id === selectedBoardId) || BOARDS[0];
  }, [selectedBoardId]);

  // Conteo dinámico de firmwares por categoría para la placa seleccionada
  const categoryCounts = useMemo(() => {
    const counts: Record<FirmwareCategory, number> = {
      microros: 0,
      standalone_iot: 0,
      hardware_demo: 0,
    };
    FIRMWARE_CATALOG.forEach((item) => {
      const matchesBoard =
        item.board === selectedBoardId ||
        (selectedBoardId === "esp32dev" && item.board === "denky32") ||
        item.id.includes("universal");
      if (matchesBoard && counts[item.category] !== undefined) {
        counts[item.category]++;
      }
    });
    return counts;
  }, [selectedBoardId]);

  // Filtrado de items por placa y categoría
  const filteredItems = useMemo(() => {
    return FIRMWARE_CATALOG.filter((item) => {
      const matchesBoard =
        item.board === selectedBoardId ||
        (selectedBoardId === "esp32dev" && item.board === "denky32") ||
        item.id.includes("universal");

      const matchesCategory = item.category === selectedCategory;
      return matchesBoard && matchesCategory;
    });
  }, [selectedBoardId, selectedCategory]);

  const fallbackItems = useMemo(() => {
    if (filteredItems.length > 0) return filteredItems;
    return FIRMWARE_CATALOG.filter((item) => item.category === selectedCategory);
  }, [filteredItems, selectedCategory]);

  const displayedItems = filteredItems.length > 0 ? filteredItems : fallbackItems;

  // Subtítulos informativos para cada categoría
  const categorySubtitles: Record<FirmwareCategory, string> = {
    microros: "Nodos ROS 2 Humble & Wi-Fi",
    standalone_iot: "Web Server & Control GPIO",
    hardware_demo: "Diagnóstico, Buses & LCD",
  };

  // Manejador: Enviar a Tarjeta 2 (Flasheador Web Serial USB)
  const handleLoadToFlasher = async (item: FirmwareItem) => {
    setLoadingAction({ id: item.id, target: "usb" });
    onLog(`[Catálogo USB] Preparando imagen unificada (0x0000) para ${item.title}...`);

    try {
      const entry = await loadFirmwareBinary(item, onLog);
      onLoadBinaryToFlasher(entry);
      setLoadedUsbItemId(item.id);
      onLog(
        `[Catálogo USB] ✅ '${entry.name}' cargado en el Flasheador Web (0x0000).`
      );
    } catch (err) {
      onLog(`[Catálogo USB] ❌ Error al preparar firmware: ${err}`);
    } finally {
      setLoadingAction(null);
    }
  };

  // Manejador: Enviar a Tarjeta 3 (Actualizaciones OTA Wi-Fi)
  const handleLoadToOta = async (item: FirmwareItem) => {
    if (!item.otaSupported) return;
    setLoadingAction({ id: item.id, target: "ota" });
    onLog(`[Catálogo OTA] Preparando binario de aplicación OTA para ${item.title}...`);

    try {
      const otaFile = await loadOtaFirmwareFile(item, onLog);
      if (onLoadBinaryToOta) {
        onLoadBinaryToOta(otaFile);
        setLoadedOtaItemId(item.id);
        onLog(
          `[Catálogo OTA] 📡 '${otaFile.name}' cargado en Actualizaciones OTA. Listo para enviar por Wi-Fi.`
        );
      }
    } catch (err) {
      onLog(`[Catálogo OTA] ❌ Error al preparar archivo OTA: ${err}`);
    } finally {
      setLoadingAction(null);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch (err) {
      console.warn("Error al copiar:", err);
    }
  };

  return (
    <div className="rounded-2xl border border-app-grid bg-app-panel p-4 sm:p-6 lg:p-7 shadow-xl backdrop-blur flex flex-col space-y-6 w-full">
      {/* Barra Superior de Estado y Badges de Carga */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-app-grid/60">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-app-primary/15 border border-app-primary/30 flex items-center justify-center text-app-primary shrink-0 shadow-sm">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm sm:text-base font-bold text-app-text">
                {translate("4. Firmware Generator & Catalog")}
              </span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-app-primary/15 text-app-primary border border-app-primary/30 font-semibold">
                Zero-Install
              </span>
            </div>
            <p className="text-xs text-app-muted">
              {translate("Send precompiled firmwares to USB Flasher or OTA Updater")}
            </p>
          </div>
        </div>

        {/* Badges de estado cargado en Flasheador USB o OTA Wi-Fi */}
        <div className="flex items-center gap-2 flex-wrap">
          {loadedUsbItemId && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono bg-app-cyan/15 text-app-cyan border border-app-cyan/40 font-semibold">
              <Usb className="w-3.5 h-3.5" /> {translate("In USB Flasher")}
            </span>
          )}
          {loadedOtaItemId && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono bg-app-green/15 text-app-green border border-app-green/40 font-semibold">
              <Wifi className="w-3.5 h-3.5" /> {translate("In OTA Wi-Fi")}
            </span>
          )}
        </div>
      </div>

      {/* Selector de Placa Destino y Ficha Técnica */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <label
            htmlFor="firmware-board-select"
            className="text-xs sm:text-sm font-semibold text-app-text flex items-center gap-2"
          >
            <Cpu className="w-4 h-4 text-app-orange" />
            {translate("Selected Target Board:")}
          </label>
          <span className="text-xs font-mono text-app-cyan bg-app-bg px-2.5 py-0.5 rounded-md border border-app-grid">
            {currentBoard.flash}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2">
            <select
              id="firmware-board-select"
              value={selectedBoardId}
              onChange={(e) => setSelectedBoardId(e.target.value as BoardTargetId)}
              className="w-full bg-app-bg border border-app-grid rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-mono text-app-text focus:border-app-primary focus:outline-none transition shadow-sm"
            >
              {BOARDS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.chip})
                </option>
              ))}
            </select>
          </div>

          {/* Ficha técnica compacta de la placa */}
          <div className="p-2.5 rounded-xl bg-app-bg border border-app-grid text-xs flex items-center justify-between gap-2 text-app-muted">
            <div className="flex items-center gap-2 truncate">
              <HardDrive className="w-3.5 h-3.5 text-app-muted shrink-0" />
              <span className="truncate">{currentBoard.description}</span>
            </div>
            <span className="shrink-0 text-[10px] font-mono font-medium text-app-text px-2 py-0.5 rounded bg-app-panel border border-app-grid">
              {currentBoard.badge}
            </span>
          </div>
        </div>
      </div>

      {/* Pestañas de Categoría: Alto Contraste con Indicadores y Contadores */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-mono uppercase tracking-wider text-app-muted font-bold flex items-center gap-2">
          <span>{translate("Available Firmware Categories")}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5 p-2 rounded-2xl bg-app-bg/90 border border-app-grid shadow-inner">
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            const Icon =
              cat.id === "microros"
                ? Bot
                : cat.id === "standalone_iot"
                ? Zap
                : Monitor;
            const count = categoryCounts[cat.id] ?? 0;

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`flex items-center justify-between gap-2 py-2.5 px-3 rounded-xl text-left transition cursor-pointer select-none ${
                  isSelected
                    ? "bg-app-panel text-app-text border-2 border-app-primary shadow-md ring-1 ring-app-primary/20 font-bold"
                    : "bg-app-panel/40 border border-app-grid/70 text-app-muted hover:text-app-text hover:bg-app-panel hover:border-app-primary/40 font-medium"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <div
                    className={`p-1.5 rounded-lg shrink-0 ${
                      isSelected
                        ? "bg-app-primary/20 text-app-primary"
                        : "bg-app-bg text-app-muted"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="truncate text-left min-w-0 flex-1">
                    <span className="text-xs sm:text-sm font-semibold block truncate">
                      {translate(cat.label)}
                    </span>
                    <span className="text-[10px] text-app-muted block truncate font-normal hidden xl:block">
                      {translate(categorySubtitles[cat.id])}
                    </span>
                  </div>
                </div>

                <span
                  className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                    isSelected
                      ? "bg-app-primary/20 text-app-primary border-app-primary/40"
                      : "bg-app-bg text-app-muted border-app-grid"
                  }`}
                >
                  <span className="inline xl:hidden">{count}</span>
                  <span className="hidden xl:inline">{count} {translate(count === 1 ? "firmware" : "firmwares")}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Lista / Showcase de Firmwares: Distribución Optimizada sin Espacios Vacíos */}
      {displayedItems.length === 1 ? (
        // SHOWCASE FULL-WIDTH: Cuando solo hay 1 firmware (ej. micro-ROS para Denky32), llena toda la pantalla elegantemente
        (() => {
          const item = displayedItems[0];
          const isUsbLoading =
            loadingAction?.id === item.id && loadingAction?.target === "usb";
          const isOtaLoading =
            loadingAction?.id === item.id && loadingAction?.target === "ota";
          const isUsbLoaded = loadedUsbItemId === item.id;
          const isOtaLoaded = loadedOtaItemId === item.id;

          return (
            <div
              key={item.id}
              className={`w-full rounded-2xl border-2 transition-all p-5 sm:p-6 lg:p-7 shadow-lg ${
                isUsbLoaded || isOtaLoaded
                  ? "border-app-cyan bg-app-panel shadow-[0_0_25px_rgba(34,211,238,0.12)]"
                  : "border-app-grid bg-app-bg hover:border-app-primary/50"
              }`}
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                {/* Columna Izquierda: Información Detallada y Funcionalidades (7 Cols) */}
                <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
                  <div>
                    {/* Badges y Título */}
                    <div className="flex items-center gap-2 flex-wrap mb-2">
                      <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-app-orange/15 text-app-orange border border-app-orange/30 font-semibold">
                        {item.badge}
                      </span>
                      <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-app-panel border border-app-grid text-app-muted font-medium">
                        {item.binarySizeEstimate}
                      </span>
                      {item.otaSupported && (
                        <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-app-green/15 text-app-green border border-app-green/30 font-semibold flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> OTA Wi-Fi Ready
                        </span>
                      )}
                    </div>

                    <h3 className="text-base sm:text-xl font-bold text-app-text tracking-tight leading-tight">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-app-cyan font-mono mt-1 font-medium">
                      {item.tagline}
                    </p>

                    <p className="text-xs sm:text-sm text-app-muted mt-3 leading-relaxed">
                      {item.description}
                    </p>

                    {/* Chips de Datos Rápidos: Access Point, OTA URL, Address */}
                    <div className="mt-4 flex flex-wrap gap-2 text-xs font-mono">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-app-panel border border-app-grid text-app-text">
                        <Wifi className="w-3.5 h-3.5 text-app-cyan" />
                        AP: <b className="text-app-cyan">{item.portalSsid}</b> ({item.portalIp})
                      </span>

                      {item.otaSupported ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-app-panel border border-app-grid text-app-text">
                          <CheckCircle2 className="w-3.5 h-3.5 text-app-green" />
                          OTA Wi-Fi: <b className="text-app-green">/update</b>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-app-panel border border-app-grid text-app-muted">
                          <Usb className="w-3.5 h-3.5 text-app-orange" />
                          Solo USB
                        </span>
                      )}

                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-app-panel border border-app-grid text-app-muted">
                        <Layers className="w-3.5 h-3.5 text-app-primary" />
                        Offset: 0x0000 (Merged)
                      </span>
                    </div>

                    {/* Lista de características clave */}
                    <div className="mt-4 pt-3.5 border-t border-app-grid/50">
                      <span className="text-xs font-bold text-app-text uppercase tracking-wider block mb-2 font-mono">
                        {translate("Firmware Features")}
                      </span>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-app-muted">
                        {item.features.map((feat, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="text-app-green font-bold shrink-0 mt-0.5">✓</span>
                            <span className="leading-snug">{translate(feat)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Botón Ver Código C++ */}
                  <div className="pt-3">
                    <button
                      type="button"
                      onClick={() => setPreviewItem(item)}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-app-grid hover:border-app-cyan bg-app-panel text-xs font-medium text-app-text transition cursor-pointer hover:text-app-cyan"
                    >
                      <Code2 className="w-4 h-4 text-app-cyan" />
                      <span>{translate("View C++ Source Code & Captive Portal")}</span>
                    </button>
                  </div>
                </div>

                {/* Columna Derecha: Panel de Despliegue y Acciones Directas (5 Cols) */}
                <div className="lg:col-span-5 flex flex-col justify-between bg-app-panel rounded-2xl border border-app-grid p-4 sm:p-5 space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-app-grid/50">
                      <span className="text-xs font-bold uppercase tracking-wider text-app-text font-mono flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-app-green" />
                        {translate("Quick Deployment")}
                      </span>
                      <span className="text-[11px] font-mono text-app-primary font-bold">
                        {translate("100% Plug & Play")}
                      </span>
                    </div>

                    {/* Resumen de compatibilidad */}
                    <div className="space-y-2 text-xs font-mono bg-app-bg/80 p-3 rounded-xl border border-app-grid/70 text-app-muted">
                      <div className="flex justify-between">
                        <span>{translate("Target Board:")}</span>
                        <span className="text-app-text font-bold">{currentBoard.name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>{translate("Microcontroller:")}</span>
                        <span className="text-app-cyan font-semibold">{currentBoard.chip}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>{translate("USB Flash:")}</span>
                        <span className="text-app-primary font-semibold">0x0000 (Merged)</span>
                      </div>
                      <div className="flex justify-between">
                        <span>{translate("OTA Update:")}</span>
                        <span className="text-app-green font-semibold">Wi-Fi HTTP /update</span>
                      </div>
                    </div>
                  </div>

                  {/* Botones de Acción Prominentes */}
                  <div className="space-y-2.5 pt-2">
                    {/* Botón 1: Enviar al Flasheador USB */}
                    <button
                      type="button"
                      onClick={() => handleLoadToFlasher(item)}
                      disabled={isUsbLoading}
                      title={translate("Flash via USB Serial cable with esptool-js")}
                      className={`w-full py-3 px-4 rounded-xl font-bold text-xs flex flex-col items-center justify-center gap-1 transition cursor-pointer shadow-md disabled:opacity-50 ${
                        isUsbLoaded
                          ? "bg-app-cyan/20 border-2 border-app-cyan text-app-cyan"
                          : "bg-app-bg hover:bg-app-panel-subtle border-2 border-app-grid hover:border-app-cyan text-app-text"
                      }`}
                    >
                      <div className="flex items-center gap-2 text-sm">
                        {isUsbLoading ? (
                          <Download className="w-4 h-4 animate-bounce text-app-cyan" />
                        ) : isUsbLoaded ? (
                          <Check className="w-4 h-4 text-app-cyan" />
                        ) : (
                          <Usb className="w-4 h-4 text-app-cyan" />
                        )}
                        <span>
                          {isUsbLoaded ? `✅ ${translate("Loaded in USB Flasher")}` : `🚀 ${translate("Load into USB Flasher (0x0000)")}`}
                        </span>
                      </div>
                      <span className="text-[10px] text-app-muted font-normal font-mono">
                        {translate("Flash via USB Serial cable with esptool-js")}
                      </span>
                    </button>

                    {/* Botón 2: Enviar a OTA Wi-Fi */}
                    {item.otaSupported ? (
                      <button
                        type="button"
                        onClick={() => handleLoadToOta(item)}
                        disabled={isOtaLoading}
                        title={translate("Wireless update via /update endpoint without cables")}
                        className={`w-full py-3 px-4 rounded-xl font-bold text-xs flex flex-col items-center justify-center gap-1 transition cursor-pointer shadow-md disabled:opacity-50 ${
                          isOtaLoaded
                            ? "bg-app-green/20 border-2 border-app-green text-app-green"
                            : "bg-app-primary hover:bg-app-primary/90 text-slate-950 font-bold"
                        }`}
                      >
                        <div className="flex items-center gap-2 text-sm">
                          {isOtaLoading ? (
                            <Radio className="w-4 h-4 animate-spin" />
                          ) : isOtaLoaded ? (
                            <Check className="w-4 h-4" />
                          ) : (
                            <Wifi className="w-4 h-4" />
                          )}
                          <span>
                            {isOtaLoaded ? `✅ ${translate("Loaded in OTA Updater")}` : `📡 ${translate("Load into OTA Updater (Wi-Fi)")}`}
                          </span>
                        </div>
                        <span className={`text-[10px] font-normal font-mono ${isOtaLoaded ? "text-app-green" : "text-slate-900"}`}>
                          {translate("Wireless update via /update endpoint without cables")}
                        </span>
                      </button>
                    ) : (
                      <div className="py-2.5 px-3 rounded-xl font-mono text-center text-xs text-app-muted bg-app-bg border border-app-grid select-none">
                        {translate("OTA update not available for this variant (USB only)")}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })()
      ) : (
        // MULTI-ITEM GRID: Cuando hay 2 o más firmwares, los muestra en grid balanceado
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1">
          {displayedItems.map((item) => {
            const isUsbLoading =
              loadingAction?.id === item.id && loadingAction?.target === "usb";
            const isOtaLoading =
              loadingAction?.id === item.id && loadingAction?.target === "ota";
            const isUsbLoaded = loadedUsbItemId === item.id;
            const isOtaLoaded = loadedOtaItemId === item.id;

            return (
              <div
                key={item.id}
                className={`p-5 rounded-2xl border transition-all flex flex-col justify-between ${
                  isUsbLoaded || isOtaLoaded
                    ? "border-app-cyan/70 bg-app-panel shadow-[0_0_20px_rgba(34,211,238,0.12)]"
                    : "border-app-grid bg-app-bg hover:border-app-primary/50"
                }`}
              >
                <div>
                  {/* Título & Badges */}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm sm:text-base font-bold text-app-text leading-snug">
                          {item.title}
                        </h3>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-app-orange/15 text-app-orange border border-app-orange/30 font-semibold">
                          {item.badge}
                        </span>
                      </div>
                      <p className="text-xs text-app-cyan font-mono mt-1">
                        {item.tagline}
                      </p>
                    </div>

                    <span className="text-[11px] font-mono text-app-muted shrink-0 bg-app-panel px-2.5 py-1 rounded-md border border-app-grid">
                      {item.binarySizeEstimate}
                    </span>
                  </div>

                  {/* Descripción */}
                  <p className="text-xs text-app-muted mt-2.5 leading-relaxed">
                    {item.description}
                  </p>

                  {/* Portal Cautivo & OTA Features */}
                  <div className="mt-3.5 flex flex-wrap gap-2 text-xs font-mono">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-app-panel border border-app-grid text-app-text">
                      <Wifi className="w-3.5 h-3.5 text-app-cyan" />
                      AP: <b className="text-app-cyan">{item.portalSsid}</b> ({item.portalIp})
                    </span>

                    {item.otaSupported ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-app-panel border border-app-grid text-app-text">
                        <CheckCircle2 className="w-3.5 h-3.5 text-app-green" />
                        OTA Wi-Fi: <b className="text-app-green">/update</b>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-app-panel border border-app-grid text-app-muted">
                        <Usb className="w-3.5 h-3.5 text-app-orange" />
                        Solo USB
                      </span>
                    )}

                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-app-panel border border-app-grid text-app-muted">
                      <Layers className="w-3.5 h-3.5" />
                      0x0000 Merged
                    </span>
                  </div>

                  {/* Lista de características clave */}
                  <ul className="mt-3.5 space-y-1.5 text-xs text-app-muted border-t border-app-grid/50 pt-3">
                    {item.features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-app-primary font-bold leading-none">›</span>
                        <span className="leading-relaxed">{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Acciones del Item: Código | A Flasheador USB | A OTA Wi-Fi */}
                <div className="mt-5 pt-3 border-t border-app-grid/50 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewItem(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-app-grid hover:border-app-cyan/60 bg-app-panel text-xs font-medium text-app-text transition cursor-pointer hover:text-app-cyan"
                  >
                    <Code2 className="w-4 h-4" />
                    <span>{translate("Code")}</span>
                  </button>

                  <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                    {/* Botón 1: Enviar al Flasheador USB */}
                    <button
                      type="button"
                      onClick={() => handleLoadToFlasher(item)}
                      disabled={isUsbLoading}
                      title={translate("Flash via USB Serial cable with esptool-js")}
                      className={`py-2 px-3 sm:px-3.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow disabled:opacity-50 ${
                        isUsbLoaded
                          ? "bg-app-cyan/20 border border-app-cyan text-app-cyan"
                          : "bg-app-panel hover:bg-app-panel/80 border border-app-grid hover:border-app-cyan text-app-text"
                      }`}
                    >
                      {isUsbLoading ? (
                        <Download className="w-3.5 h-3.5 animate-bounce text-app-cyan" />
                      ) : isUsbLoaded ? (
                        <Check className="w-3.5 h-3.5 text-app-cyan" />
                      ) : (
                        <Usb className="w-3.5 h-3.5 text-app-cyan" />
                      )}
                      <span>
                        {isUsbLoaded ? translate("In USB Flasher") : translate("To USB Flasher")}
                      </span>
                    </button>

                    {/* Botón 2: Enviar a OTA Wi-Fi */}
                    {item.otaSupported ? (
                      <button
                        type="button"
                        onClick={() => handleLoadToOta(item)}
                        disabled={isOtaLoading}
                        title={translate("Wireless update via /update endpoint without cables")}
                        className={`py-2 px-3 sm:px-3.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow disabled:opacity-50 ${
                          isOtaLoaded
                            ? "bg-app-green/20 border border-app-green text-app-green"
                            : "bg-app-primary hover:bg-app-primary/90 text-slate-950 font-bold"
                        }`}
                      >
                        {isOtaLoading ? (
                          <Radio className="w-3.5 h-3.5 animate-spin" />
                        ) : isOtaLoaded ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Wifi className="w-3.5 h-3.5" />
                        )}
                        <span>{isOtaLoaded ? translate("In OTA Wi-Fi") : translate("To OTA (Wi-Fi)")}</span>
                      </button>
                    ) : (
                      <span className="py-2 px-3 rounded-xl font-mono text-[11px] text-app-muted bg-app-bg border border-app-grid cursor-not-allowed select-none">
                        {translate("OTA update not available for this variant (USB only)")}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pie de la tarjeta */}
      <div className="pt-3 border-t border-app-grid/60 flex items-center justify-between text-xs text-app-muted font-mono">
        <span>{translate("Dual Flasher: USB Serial or Wi-Fi OTA")}</span>
        <span className="text-app-orange font-semibold">{translate("100% Plug & Play")}</span>
      </div>

      {/* Modal / Dialog de Código C++ y Captive Portal */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn">
          <div className="bg-app-panel border border-app-grid rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Header del Modal */}
            <div className="p-4 border-b border-app-grid flex items-center justify-between bg-app-bg/50">
              <div className="flex items-center gap-2.5">
                <Code2 className="w-5 h-5 text-app-cyan" />
                <div>
                  <h3 className="text-sm font-semibold text-app-text">
                    {translate("C++ Code & Helper")}: {previewItem.title}
                  </h3>
                  <p className="text-xs text-app-muted">
                    {translate("Captive Portal")}:{" "}
                    <b className="text-app-cyan">{previewItem.portalSsid}</b> (IP{" "}
                    {previewItem.portalIp})
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="p-1 rounded-lg text-app-muted hover:text-app-text hover:bg-app-grid/30 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Código */}
            <div className="p-4 overflow-y-auto flex-1 font-mono text-xs bg-[#08101a] text-gray-200">
              <pre className="whitespace-pre-wrap leading-relaxed">
                {previewItem.cppSourcePreview}
              </pre>
            </div>

            {/* Footer del Modal */}
            <div className="p-3.5 border-t border-app-grid flex flex-wrap items-center justify-between gap-2 bg-app-bg/50">
              <button
                type="button"
                onClick={() => handleCopyCode(previewItem.cppSourcePreview)}
                className="px-3.5 py-2 rounded-xl border border-app-grid hover:border-app-cyan bg-app-panel text-xs font-medium text-app-text flex items-center gap-1.5 transition cursor-pointer"
              >
                {copiedCode ? (
                  <>
                    <Check className="w-4 h-4 text-app-green" />
                    <span className="text-app-green font-semibold">{translate("Copied")}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>{translate("Copy Code")}</span>
                  </>
                )}
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    handleLoadToFlasher(previewItem);
                    setPreviewItem(null);
                  }}
                  className="px-3.5 py-2 rounded-xl border border-app-grid hover:border-app-cyan bg-app-panel text-app-text font-semibold text-xs flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Usb className="w-4 h-4 text-app-cyan" />
                  {translate("To USB Flasher")}
                </button>

                {previewItem.otaSupported && (
                  <button
                    type="button"
                    onClick={() => {
                      handleLoadToOta(previewItem);
                      setPreviewItem(null);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-app-primary text-slate-950 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer hover:bg-app-primary/90"
                  >
                    <Wifi className="w-4 h-4" />
                    {translate("To OTA (Wi-Fi)")}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
