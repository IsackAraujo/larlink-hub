"use client";

import Link from "next/link";
import { LANGS } from "./i18n";
import { useLang } from "./LangProvider";
import { RetroButton } from "./RetroButton";
import { Terminal } from "./Terminal";

/** Cabeçalho fixo de todas as páginas do produto: mini terminal, idioma e o botão. */
export function TopBar() {
  const { lang, setLang, t } = useLang();
  return (
    <header className="top">
      <div className="bar gut">
        <Link className="logo" href="/" aria-label="Larlink, início">
          Larlink
        </Link>
        <Terminal rows={3} className="miniterm mono" />
        <div className="right">
          <div className="lang" role="group" aria-label="Idioma">
            {LANGS.map((l) => (
              <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)}>
                {l.toUpperCase()}
              </button>
            ))}
          </div>
          <RetroButton href="/buscar" size="sm">
            {t("cta")}
          </RetroButton>
        </div>
      </div>
      <div className="strip mono" aria-hidden="true">
        <div className="marq">
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i}>● {t("strip")}</span>
          ))}
        </div>
      </div>
    </header>
  );
}
