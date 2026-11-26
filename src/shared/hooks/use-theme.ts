"use client";

import { useSyncExternalStore, useCallback, useEffect } from "react";

export type Theme = "dark" | "light";

const THEME_STORAGE_KEY = "flasherlab-theme";

function subscribeTheme(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("flasherlab-theme-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("flasherlab-theme-change", callback);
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

const emptySubscribe = () => () => {};
function getMountedSnapshot(): boolean {
  return true;
}
function getServerMountedSnapshot(): boolean {
  return false;
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getServerThemeSnapshot);
  const mounted = useSyncExternalStore(emptySubscribe, getMountedSnapshot, getServerMountedSnapshot);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-theme", theme);
    if (theme === "light") {
      root.classList.add("light");
      root.classList.remove("dark");
    } else {
      root.classList.add("dark");
      root.classList.remove("light");
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    const nextTheme: Theme = theme === "dark" ? "light" : "dark";
    localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    window.dispatchEvent(new Event("flasherlab-theme-change"));
  }, [theme]);

  const setTheme = useCallback((newTheme: Theme) => {
    localStorage.setItem(THEME_STORAGE_KEY, newTheme);
    window.dispatchEvent(new Event("flasherlab-theme-change"));
  }, []);

  return { theme, toggleTheme, setTheme, mounted };
}
