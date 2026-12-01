"use client";

import Link from "next/link";
import { LANGS } from "./i18n";
import { useLang } from "./LangProvider";

export function TopBar() {
  const { lang, setLang } = useLang();
  return (
    <header className="top gut">
      <Link className="logo" href="/" aria-label="Larlink, início">
        Larlink
      </Link>
      <div className="lang" role="group" aria-label="Idioma">
        {LANGS.map((l) => (
          <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)}>
            {l.toUpperCase()}
          </button>
        ))}
      </div>
    </header>
  );
}
