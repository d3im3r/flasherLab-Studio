"use client";

import { Sun, Moon } from "lucide-react";
import { useTheme } from "../hooks/use-theme";

export function ThemeToggle() {
  const { theme, setTheme, mounted } = useTheme();

  if (!mounted) {
    return (
      <div className="w-16 h-8 rounded-full bg-app-panel border border-app-grid/60 opacity-60" />
    );
  }

  const isLight = theme === "light";

  return (
    <div
      className="inline-flex items-center p-0.5 rounded-full bg-app-bg border border-app-grid shadow-inner"
      role="group"
      aria-label="Selector de tema claro y oscuro"
    >
      {/* Botón Luna (Modo Oscuro) */}
      <button
        type="button"
        onClick={() => setTheme("dark")}
        className={`p-1.5 rounded-full transition-all cursor-pointer ${
          !isLight
            ? "bg-app-panel text-app-cyan shadow-sm border border-app-grid/80"
            : "text-app-muted hover:text-app-text"
        }`}
        title="Activar Tema Oscuro"
        aria-pressed={!isLight}
      >
        <Moon className="w-3.5 h-3.5" />
      </button>

      {/* Botón Sol (Modo Claro) */}
      <button
        type="button"
        onClick={() => setTheme("light")}
        className={`p-1.5 rounded-full transition-all cursor-pointer ${
          isLight
            ? "bg-app-panel text-app-orange shadow-sm border border-app-grid/80"
            : "text-app-muted hover:text-app-text"
        }`}
        title="Activar Tema Claro"
        aria-pressed={isLight}
      >
        <Sun className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
