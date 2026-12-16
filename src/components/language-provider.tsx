"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { AppLanguage, translateText } from "@/lib/translations";

interface LanguageContextValue {
  language: AppLanguage;
  toggleLanguage: () => void;
  setLanguage: (lang: AppLanguage) => void;
  t: (text: string) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: "en",
  toggleLanguage: () => {},
  setLanguage: () => {},
  t: (text) => text,
});

export const useLanguage = () => useContext(LanguageContext);

function flattenNodeText(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(flattenNodeText).join("");
  }
  return "";
}

export function T({ children }: { children: React.ReactNode }) {
  const { t } = useLanguage();
  const raw = typeof children === "string" ? children : flattenNodeText(children);
  return <span suppressHydrationWarning>{t(raw)}</span>;
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<AppLanguage>("en");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      const saved = window.localStorage.getItem("llk_lang") as AppLanguage | null;
      if (saved === "kn" || saved === "en") {
        setLanguageState(saved);
        document.documentElement.lang = saved;
      }
    } catch {
      // Ignore storage access issues
    }
  }, []);

  const setLanguage = (next: AppLanguage) => {
    try {
      window.localStorage.setItem("llk_lang", next);
      document.documentElement.lang = next;
    } catch {
      // Ignore storage access issues
    }
    setLanguageState(next);
  };

  const toggleLanguage = () => {
    setLanguage(language === "en" ? "kn" : "en");
  };

  const t = (text: string) => {
    if (!mounted) return text;
    return translateText(text, language);
  };

  return (
    <LanguageContext.Provider value={{ language, toggleLanguage, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}