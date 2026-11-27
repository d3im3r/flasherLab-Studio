"use client";

import { useSyncExternalStore, useCallback, useEffect } from "react";

export type Theme = "dark" | "light";
export type Palette = "default" | "d3im3r" | "clean-slate";

export const PALETTES = [
  { id: "default", label: "default" },
  { id: "d3im3r", label: "d3im3r" },
  { id: "clean-slate", label: "clean-slate" },
] as const;

const THEME_STORAGE_KEY = "flasherlab-theme";
const PALETTE_STORAGE_KEY = "flasherlab-palette";

function subscribeTheme(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("flasherlab-theme-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("flasherlab-theme-change", callback);
  };
}

function subscribePalette(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("flasherlab-palette-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("flasherlab-palette-change", callback);
  };
}

function getThemeSnapshot(): Theme {
  if (typeof window === "undefined") return "dark";
  const saved = localStorage.getItem(THEME_STORAGE_KEY);
  if (saved === "light" || saved === "dark") return saved;
  return "dark";
}

function getServerThemeSnapshot(): Theme {
  return "dark";
}

function getPaletteSnapshot(): Palette {
  if (typeof window === "undefined") return "default";
  const saved = localStorage.getItem(PALETTE_STORAGE_KEY) as Palette;
  if (saved === "default" || saved === "d3im3r" || saved === "clean-slate") return saved;
  return "default";
}

function getServerPaletteSnapshot(): Palette {
  return "default";
}

const emptySubscribe = () => () => {};
function getMountedSnapshot(): boolean {
  return true;
}
function getServerMountedSnapshot(): boolean {
  return false;
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getServerThemeSnapshot);
  const palette = useSyncExternalStore(subscribePalette, getPaletteSnapshot, getServerPaletteSnapshot);
  const mounted = useSyncExternalStore(emptySubscribe, getMountedSnapshot, getServerMountedSnapshot);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-theme", theme);
    root.setAttribute("data-palette", palette);
    if (theme === "light") {
      root.classList.add("light");
      root.classList.remove("dark");
    } else {
      root.classList.add("dark");
      root.classList.remove("light");
    }
  }, [theme, palette]);

  const toggleTheme = useCallback(() => {
    const nextTheme: Theme = theme === "dark" ? "light" : "dark";
    localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    window.dispatchEvent(new Event("flasherlab-theme-change"));
  }, [theme]);

  const setTheme = useCallback((newTheme: Theme) => {
    localStorage.setItem(THEME_STORAGE_KEY, newTheme);
    window.dispatchEvent(new Event("flasherlab-theme-change"));
  }, []);

  const setPalette = useCallback((newPalette: Palette) => {
    localStorage.setItem(PALETTE_STORAGE_KEY, newPalette);
    window.dispatchEvent(new Event("flasherlab-palette-change"));
  }, []);

  return { theme, toggleTheme, setTheme, palette, setPalette, mounted };
}
