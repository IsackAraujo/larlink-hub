"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { COPY, LANGS, type Lang } from "./i18n";
import { COPY_APP } from "./i18n-app";

type Vars = Record<string, string | number>;
type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (k: string, vars?: Vars) => string };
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

  const t = (k: string, vars?: Vars) => {
    const raw = COPY[lang][k] ?? COPY_APP[lang][k] ?? COPY.pt[k] ?? COPY_APP.pt[k] ?? k;
    return vars ? raw.replace(/\{(\w+)\}/g, (_, v: string) => String(vars[v] ?? "")) : raw;
  };
  return <LangContext.Provider value={{ lang, setLang, t }}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);

/** Texto traduzido dentro de Server Components. */
export function T({ k, vars }: { k: string; vars?: Vars }) {
  const { t } = useLang();
  return <>{t(k, vars)}</>;
}
