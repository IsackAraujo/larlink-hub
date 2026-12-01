"use client";

import { GlassCard } from "@/components/ui/GlassCard";
import { Input } from "@/components/ui/Input";
import { Segmented } from "@/components/ui/Segmented";
import { useMemo, useState } from "react";

export type Objection = { id: string; titulo: string; categoria: string; como_responder: string | null };

export const CATEGORIA_LABEL: Record<string, string> = {
  preco: "Preço",
  timing: "Momento",
  confianca: "Confiança",
  produto: "Produto",
  concorrente: "Concorrente",
  outro: "Outras",
};

export function ObjectionLibrary({ items }: { items: Objection[] }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("todas");
  const [open, setOpen] = useState<string | null>(null);

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return items.filter(
      (o) =>
        (cat === "todas" || o.categoria === cat) &&
        (!term || o.titulo.toLowerCase().includes(term) || (o.como_responder ?? "").toLowerCase().includes(term)),
    );
  }, [items, q, cat]);

  const cats = ["todas", ...Object.keys(CATEGORIA_LABEL).filter((c) => items.some((o) => o.categoria === c))];

  return (
    <>
      <Input aria-label="Buscar objeção" placeholder="O que o lead disse? Ex.: caro, sócio, robô" value={q} onChange={(e) => setQ(e.target.value)} />
      <Segmented
        label="Categoria"
        value={cat}
        onChange={setCat}
        className="overflow-x-auto"
        options={cats.map((c) => ({ value: c, label: c === "todas" ? "Todas" : (CATEGORIA_LABEL[c] ?? c) }))}
      />
      <div className="flex flex-col gap-3">
        {shown.length === 0 && (
          <GlassCard>
            <p className="text-sm text-text-2">Nada encontrado. Tente outra palavra.</p>
          </GlassCard>
        )}
        {shown.map((o) => {
          const isOpen = open === o.id || q.trim().length > 0;
          return (
            <GlassCard key={o.id} className="p-0 md:p-0">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpen(open === o.id ? null : o.id)}
                className="flex min-h-14 w-full items-center justify-between gap-3 px-4 py-3 text-left md:px-6"
              >
                <span className="font-semibold text-text">“{o.titulo}”</span>
                <span className="shrink-0 text-xs text-text-3">{CATEGORIA_LABEL[o.categoria] ?? o.categoria}</span>
              </button>
              {isOpen && o.como_responder && (
                <p className="border-t border-line px-4 py-3 text-[15px] leading-relaxed text-text md:px-6">{o.como_responder}</p>
              )}
            </GlassCard>
          );
        })}
      </div>
    </>
  );
}
