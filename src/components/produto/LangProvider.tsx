"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { COPY, LANGS, type Lang } from "./i18n";

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (k: string) => string };
const LangContext = createContext<Ctx>({ lang: "pt", setLang: () => {}, t: (k) => COPY.pt[k] ?? k });

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("pt");

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const saved = localStorage.getItem("ll-lang") as Lang | null;
        if (saved && LANGS.includes(saved)) setLangState(saved);
      } catch {}
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  function setLang(l: Lang) {
    setLangState(l);
    try {
      localStorage.setItem("ll-lang", l);
    } catch {}
  }

  const t = (k: string) => COPY[lang][k] ?? COPY.pt[k] ?? k;
  return <LangContext.Provider value={{ lang, setLang, t }}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);
