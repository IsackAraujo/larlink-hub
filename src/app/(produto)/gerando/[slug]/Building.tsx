"use client";

import { useLang } from "@/components/produto/LangProvider";
import Link from "next/link";
import { useEffect, useState } from "react";

export function Building({ slug, nome, instagram }: { slug: string; nome: string; instagram: string | null }) {
  const { t } = useLang();
  const steps: [string, string][] = [
    ["busca", `${nome} encontrada${instagram ? ` · ${instagram}` : ""}`],
    ["marca", "nome, cores e tom de voz definidos"],
    ["site", "página gerada · busca e contato"],
    ["atendimento", "agente pronto para responder visitantes 24h"],
    ["leads", "todo contato do site vai direto para o seu painel"],
    ["painel", "admin criado · login com Google ou e-mail"],
    ["publicação", `larlink-hub.vercel.app/s/${slug}`],
  ];
  const [done, setDone] = useState(0);

  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setInterval(() => setDone((d) => (still ? steps.length : d >= steps.length ? d : d + 1)), still ? 0 : 650);
    return () => clearInterval(timer);
  }, [steps.length]);

  return (
    <main className="flow gut gen">
      <p className="say">{t("gen").replace("{n}", nome)}</p>
      <div className="bar">
        <span style={{ width: `${Math.round((done / steps.length) * 100)}%` }} />
      </div>
      <div className="term mono" aria-live="polite">
        <div className="lines" style={{ padding: "0 16px" }}>
          {steps.slice(0, done).map(([tag, text], i) => (
            <div key={tag}>
              <b>{tag}</b> {text} {i === steps.length - 1 && <i>no ar</i>}
            </div>
          ))}
        </div>
      </div>
      {done >= steps.length && (
        <div>
          <Link className="btn" href={`/s/${slug}`}>
            {t("openSite")}
          </Link>
        </div>
      )}
    </main>
  );
}
