"use client";

import { useState } from "react";
import { useLanguage } from "@/features/language";
import {
  Usb,
  Wifi,
  Sparkles,
  RotateCcw,
  Terminal,
  PanelLeftClose,
  PanelLeftOpen,
  Cpu,
  Code2,
} from "lucide-react";

export type AppNavTab = "flasher" | "ota" | "catalog" | "compiler" | "reset" | "all";

interface AppSidebarProps {
  activeTab: AppNavTab;
  onTabChange: (tab: AppNavTab) => void;
  deviceConnected: boolean;
  flasherFilesCount: number;
  otaFileLoaded: boolean;
  terminalOpen: boolean;
  onToggleTerminal: () => void;
  logCount: number;
}

export function AppSidebar({
  activeTab,
  onTabChange,
  deviceConnected,
  flasherFilesCount,
  otaFileLoaded,
  terminalOpen,
  onToggleTerminal,
  logCount,
}: AppSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const { translate } = useLanguage();

  // 4 Primary work modules
  const navItems = [
    {
      id: "flasher" as AppNavTab,
      label: translate("USB Flasher"),
      shortLabel: translate("Flasher"),
      description: translate("Serial Connection & Flashing"),
      icon: Usb,
      badge: flasherFilesCount > 0 ? `${flasherFilesCount}` : undefined,
      dot: deviceConnected ? "green" : undefined,
    },
    {
      id: "ota" as AppNavTab,
      label: translate("OTA Updater"),
      shortLabel: translate("OTA"),
      description: translate("Local Wi-Fi Update"),
      icon: Wifi,
      badge: otaFileLoaded ? translate("Ready") : undefined,
    },
    {
      id: "catalog" as AppNavTab,
      label: translate("Zero-Install Catalog"),
      shortLabel: translate("Catalog"),
      description: translate("Firmwares ready in 1 click"),
      icon: Sparkles,
      highlight: true,
    },
    {
      id: "compiler" as AppNavTab,
      label: translate("Online Compiler"),
      shortLabel: translate("Compiler"),
      description: translate("Cloud builds with GitHub Actions"),
      icon: Code2,
    },
    {
      id: "reset" as AppNavTab,
      label: translate("NVS Restorer"),
      shortLabel: translate("NVS Reset"),
      description: translate("Clean Flash & Rescue"),
      icon: RotateCcw,
    },
  ];

  return (
    <>
      {/* 1. Sidebar for Tablet and Desktop (md and up) */}
      <aside
        className={`hidden md:flex border-r border-app-grid/60 bg-app-panel transition-all duration-300 flex-col justify-between shrink-0 select-none ${
          collapsed ? "w-16" : "w-60 lg:w-64"
        }`}
      >
        {/* Top Zone: Primary Navigation */}
        <div className="p-3 space-y-3">
          {/* Sidebar Header with Collapse Button */}
          <div
            className={`flex items-center pb-2.5 border-b border-app-grid/40 ${
              collapsed ? "justify-center" : "justify-between px-1"
            }`}
          >
            {!collapsed && (
              <span className="text-[11px] font-mono uppercase tracking-wider text-app-muted font-bold">
                {translate("Modules")}
              </span>
            )}
            <button
              type="button"
              onClick={() => setCollapsed(!collapsed)}
              className="p-1.5 rounded-lg border border-app-grid/60 bg-app-bg/60 hover:bg-app-bg hover:border-app-cyan text-app-muted hover:text-app-cyan transition cursor-pointer shadow-sm"
              title={collapsed ? translate("Expand sidebar") : translate("Collapse sidebar")}
              aria-label={collapsed ? translate("Expand sidebar") : translate("Collapse sidebar")}
            >
              {collapsed ? (
                <PanelLeftOpen className="w-4 h-4 text-app-cyan" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1.5" aria-label="Sidebar Navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all cursor-pointer relative group ${
                    isActive
                      ? "bg-app-cyan/15 text-app-cyan border border-app-cyan/40 shadow-sm font-semibold"
                      : "text-app-text/90 hover:text-app-text bg-app-bg/40 hover:bg-app-bg border border-app-grid/50 hover:border-app-grid"
                  }`}
                  title={collapsed ? `${item.label} - ${item.description}` : undefined}
                >
                  {/* Active Indicator Bar */}
                  {isActive && (
                    <span className="absolute left-0 top-2 bottom-2 w-1 bg-app-cyan rounded-r" />
                  )}

                  <div className="relative shrink-0">
                    <Icon
                      className={`w-5 h-5 ${
                        isActive
                          ? "text-app-cyan"
                          : item.highlight
                          ? "text-app-orange group-hover:text-app-text"
                          : "text-app-muted group-hover:text-app-text"
                      }`}
                    />
                    {item.dot === "green" && (
                      <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-app-green animate-pulse" />
                    )}
                  </div>

                  {!collapsed && (
                    <div className="min-w-0 flex-1 flex items-center justify-between gap-1.5">
                      <div className="truncate">
                        <div className="text-xs truncate font-medium">
                          <span className={isActive ? "text-app-cyan" : "text-app-text"}>
                            {item.label}
                          </span>
                        </div>
                        <p className="text-[10px] text-app-muted/80 truncate">
                          {item.description}
                        </p>
                      </div>

                      {/* Badge */}
                      {item.badge && (
                        <span
                          className={`text-[9px] font-mono px-1.5 py-0.5 rounded-full font-semibold shrink-0 ${
                            isActive
                              ? "bg-app-cyan text-slate-950 font-bold"
                              : "bg-app-bg border border-app-grid text-app-cyan"
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Zone: Status & Serial Monitor */}
        <div className="p-3 border-t border-app-grid/60 space-y-2.5 bg-app-panel/60">
          {!collapsed ? (
            <div className="p-2.5 rounded-lg bg-app-bg/80 border border-app-grid/60 text-xs flex items-center justify-between font-mono">
              <div className="flex items-center gap-2 truncate">
                <Cpu
                  className={`w-4 h-4 shrink-0 ${
                    deviceConnected ? "text-app-green" : "text-app-muted"
                  }`}
                />
                <span className="text-[11px] truncate text-app-text">
                  {deviceConnected ? translate("ESP32 Connected") : translate("No Connection")}
                </span>
              </div>
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  deviceConnected ? "bg-app-green animate-pulse" : "bg-app-muted/50"
                }`}
              />
            </div>
          ) : (
            <div
              className="flex justify-center p-2 rounded-lg bg-app-bg/80 border border-app-grid/60"
              title={deviceConnected ? translate("ESP32 Connected via Web Serial") : translate("No Connection")}
            >
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  deviceConnected ? "bg-app-green animate-pulse" : "bg-app-muted/50"
                }`}
              />
            </div>
          )}

          {/* Toggle Serial Monitor */}
          <button
            type="button"
            onClick={onToggleTerminal}
            className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-mono transition cursor-pointer border ${
              terminalOpen
                ? "bg-app-bg border-app-cyan/50 text-app-cyan"
                : "bg-app-bg/50 border-app-grid hover:border-app-cyan/40 text-app-muted hover:text-app-text"
            }`}
            title={translate("Open / Hide Serial Monitor")}
          >
            <div className="flex items-center gap-2">
              <Terminal className="w-3.5 h-3.5 shrink-0" />
              {!collapsed && <span>{translate("Serial Monitor")}</span>}
            </div>
            {!collapsed && (
              <span className="text-[10px] text-app-muted bg-app-panel px-1.5 py-0.5 rounded border border-app-grid">
                {logCount}
              </span>
            )}
          </button>
        </div>
      </aside>

      {/* 2. Mobile Navigation (< 768px) */}
      <nav
        className="md:hidden border-b border-app-grid/60 bg-app-panel px-2 py-1.5 flex items-center justify-around gap-1 shrink-0 overflow-x-auto"
        aria-label="Mobile Navigation"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`flex-1 py-1.5 px-2 rounded-lg flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition cursor-pointer shrink-0 ${
                isActive
                  ? "bg-app-cyan/15 text-app-cyan border border-app-cyan/40 font-semibold"
                  : "text-app-muted hover:text-app-text"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-[70px]">{item.shortLabel}</span>
            </button>
          );
        })}

        {/* Quick Terminal Button in Mobile */}
        <button
          type="button"
          onClick={onToggleTerminal}
          className={`py-1.5 px-2 rounded-lg flex flex-col items-center justify-center gap-1 text-[10px] transition cursor-pointer ${
            terminalOpen ? "text-app-cyan" : "text-app-muted"
          }`}
          title={translate("Serial Terminal")}
        >
          <Terminal className="w-4 h-4" />
          <span>{translate("Logs")} ({logCount})</span>
        </button>
      </nav>
    </>
  );
}
