"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { Languages } from "lucide-react";
import { translateText, type Language } from "./messages";

const STORAGE_KEY = "flasherlab-language";

const listeners = new Set<() => void>();
let cachedLanguage: Language | null = null;

function subscribeLanguage(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      cachedLanguage = null;
      listener();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

function getClientLanguage(): Language {
  if (cachedLanguage) return cachedLanguage;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "es" || stored === "en") {
      cachedLanguage = stored;
      return stored;
    }
  } catch {
    // Storage unavailable fallback
  }
  return "en";
}

function getServerLanguage(): Language {
  return "en";
}

function setStoredLanguage(next: Language) {
  cachedLanguage = next;
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // In-memory fallback
  }
  for (const listener of listeners) {
    listener();
  }
}

interface LanguageContextType {
  language: Language;
  select: (language: Language) => void;
  toggleLanguage: () => void;
}

const LanguageContext = createContext<LanguageContextType>({
  language: "en",
  select: () => {},
  toggleLanguage: () => {},
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const language = useSyncExternalStore(
    subscribeLanguage,
    getClientLanguage,
    getServerLanguage
  );

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const select = useCallback((next: Language) => {
    setStoredLanguage(next);
  }, []);

  const toggleLanguage = useCallback(() => {
    setStoredLanguage(language === "en" ? "es" : "en");
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, select, toggleLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const { language, select, toggleLanguage } = useContext(LanguageContext);

  const translate = useCallback(
    <T,>(value: T): T => {
      if (typeof value === "string") {
        return translateText(value, language) as unknown as T;
      }
      return value;
    },
    [language]
  );

  return { language, select, toggleLanguage, translate, t: translate };
}

export function LanguageToggle() {
  const { language, toggleLanguage } = useLanguage();
  const label = language === "en" ? "Switch to Spanish" : "Cambiar a inglés";

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      className="flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-app-grid bg-app-panel hover:bg-app-bg text-xs font-mono text-app-text transition shadow-sm cursor-pointer"
      title={label}
      aria-label={label}
    >
      <Languages className="w-3.5 h-3.5 text-app-cyan" />
      <span className="font-bold">{language.toUpperCase()}</span>
    </button>
  );
}
