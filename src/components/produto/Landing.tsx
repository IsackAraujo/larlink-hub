"use client";

import type { ReactNode } from "react";
import { useLang } from "./LangProvider";
import { RetroButton } from "./RetroButton";

type Mirrors = Record<"monolith" | "corridor" | "chrome" | "facade", ReactNode>;

export function Landing({ mirrors }: { mirrors: Mirrors }) {
  const { t } = useLang();
  const cta = (
    <div className="ctaRow">
      <RetroButton href="/buscar">{t("cta")}</RetroButton>
    </div>
  );

  return (
    <main className="land">
      <section className="hero2">
        <div className="heroImg">{mirrors.monolith}</div>
        <div className="heroText gut">
          <h1 className="display">{t("hero")}</h1>
          <p className="lead">{t("heroSub")}</p>
          {cta}
        </div>
      </section>

      <section className="block gut">
        <p className="line">{t("l1")}</p>
        <p className="line">{t("l2")}</p>
        <p className="line">{t("l3")}</p>
        {cta}
      </section>

      <section className="split gut">
        {mirrors.corridor}
        <div>
          {["r1", "r2", "r3", "r4", "r5", "r6", "r7"].map((k) => (
            <p key={k} className="rep">
              {t(k)}
            </p>
          ))}
          <p className="rep end">{t("rEnd")}</p>
          {cta}
        </div>
      </section>

      <section className="over">
        {mirrors.chrome}
        <p className="overText gut">{t("chromeT")}</p>
      </section>
      <div className="gut">{cta}</div>

      <section className="close gut">
        {mirrors.facade}
        <div>
          <h2 className="display small">{t("closeT")}</h2>
          <p className="note">{t("s4n")}</p>
          {cta}
          <p className="fine mono">{t("closeN")}</p>
        </div>
      </section>

      <footer className="foot gut">
        <span>Larlink · São Lourenço do Oeste, SC</span>
        <span>{t("foot")}</span>
      </footer>
    </main>
  );
}
