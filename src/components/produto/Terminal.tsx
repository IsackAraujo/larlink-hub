"use client";

import { useEffect, useState } from "react";

const CITIES = ["Itapema", "Balneário Camboriú", "Florianópolis", "Joinville", "Chapecó", "Curitiba", "Itajaí", "Navegantes"];
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]!;
const n = (min: number, span: number) => min + Math.floor(Math.random() * span);

type Line = { id: number; time: string; tag: string; text: string; ok?: string };

function make(id: number): Line {
  const c = pick(CITIES);
  const d = new Date();
  const time = [d.getHours(), d.getMinutes(), d.getSeconds()].map((x) => String(x).padStart(2, "0")).join(":");
  const options: Omit<Line, "id" | "time">[] = [
    { tag: "atendimento", text: `lead respondido em ${n(8, 30)}s · ${c}` },
    { tag: "qualificação", text: `compra · até R$ ${(0.6 + Math.random() * 1.8).toFixed(1).replace(".", ",")} mi · ${n(2, 3)} dorm · ${c}` },
    { tag: "agenda", text: `visita marcada sáb ${n(9, 6)}h · corretor avisado no WhatsApp` },
    { tag: "portais", text: `${n(12, 40)} imóveis sincronizados · ${c}` },
    { tag: "follow-up", text: `lead de ${c} retomado após 3 dias ·`, ok: "respondeu" },
    { tag: "relatório", text: `semana fechada · ${n(30, 60)} leads · ${n(5, 10)} visitas` },
    { tag: "anúncios", text: "criativo B pausado · custo por conversa acima do limite" },
    { tag: "reativação", text: `${n(40, 90)} leads antigos contatados · ${c}` },
  ];
  return { id, time, ...pick(options) };
}

/** Terminal decorativo: agentes trabalhando. Não fecha, não rola. */
export function Terminal({ rows = 9, className = "term gut mono", style }: { rows?: number; className?: string; style?: React.CSSProperties }) {
  const [lines, setLines] = useState<Line[]>([]);

  useEffect(() => {
    let id = 0;
    // Preenche depois de montar (horário e sorteio só no cliente, sem divergir do HTML do servidor).
    const first = setTimeout(() => setLines(Array.from({ length: rows }, () => make(id++))), 0);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = still ? undefined : setInterval(() => setLines((l) => [...l.slice(-(rows - 1)), make(id++)]), 1400);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [rows]);

  return (
    <div className={className} style={style} aria-hidden="true">
      <div className={className.includes("miniterm") ? "lines" : "lines gut"}>
        {lines.map((l) => (
          <div key={l.id}>
            {l.time} <b>{l.tag}</b> {l.text} {l.ok && <i>{l.ok}</i>}
          </div>
        ))}
      </div>
    </div>
  );
}
