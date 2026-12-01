"use client";

import Link from "next/link";
import { useLang } from "./LangProvider";
import { Terminal } from "./Terminal";
import type { ReactNode } from "react";

export function Landing({ mirrors }: { mirrors: Record<"monolith" | "corridor" | "chrome" | "facade", ReactNode> }) {
  const { t } = useLang();
  return (
    <main>
      <Terminal />

      <section className="pair p1 gut">
        <p className="say">
          {t("s1")} <em>{t("s1b")}</em>
        </p>
        {mirrors.monolith}
      </section>

      <section className="pair p2 gut">
        <p className="say">
          {t("s2")} <em>{t("s2b")}</em>
        </p>
        {mirrors.corridor}
      </section>

      <section className="pair p3">
        <p className="say">{t("s3")}</p>
        {mirrors.chrome}
      </section>

      <section className="pair p4 gut">
        {mirrors.facade}
        <div>
          <p className="say">{t("s4")}</p>
          <p className="note">{t("s4n")}</p>
        </div>
      </section>

      <div className="cta gut">
        <Link className="btn" href="/buscar">
          {t("cta")}
        </Link>
      </div>

      <footer className="foot gut">
        <span>Larlink · São Lourenço do Oeste, SC</span>
        <span>{t("foot")}</span>
      </footer>
    </main>
  );
}
