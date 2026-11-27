"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { Languages } from "lucide-react";
import { translateText, type Language } from "./messages";

const STORAGE_KEY = "flasherlab-language";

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
  const [language, setLanguage] = useState<Language>("en");

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === "es" || stored === "en") {
        setLanguage(stored);
      }
    } catch {
      // Storage unavailable fallback
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const select = useCallback((next: Language) => {
    setLanguage(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // In-memory fallback
    }
  }, []);

  const toggleLanguage = useCallback(() => {
    select(language === "en" ? "es" : "en");
  }, [language, select]);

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
