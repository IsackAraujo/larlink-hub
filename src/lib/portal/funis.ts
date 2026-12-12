/** Tipos e contas dos funis do portal. Roda no servidor e no navegador. */

export type FonteEtapa = "manual" | "meta_impressoes" | "meta_cliques" | "meta_conversas";
export type Etapa = { id: string; nome: string; posicao: number; fonte: FonteEtapa };
export type Funil = { id: string; nome: string; etapas: Etapa[] };
export type Registro = { etapa_id: string; campanha: string; dia: string; quantidade: number };
export type AnuncioDia = { dia: string; campanha: string; gasto: number; impressoes: number; cliques: number; conversas: number };
export type Periodo = "7" | "30" | "tudo";

export const FONTES: Record<FonteEtapa, string> = {
  manual: "Registro no portal",
  meta_impressoes: "Meta: impressões",
  meta_cliques: "Meta: cliques",
  meta_conversas: "Meta: conversas no WhatsApp",
};

const META_CAMPO = { meta_impressoes: "impressoes", meta_cliques: "cliques", meta_conversas: "conversas" } as const;

export function desde(hoje: string, periodo: Periodo): string {
  if (periodo === "tudo") return "0000-00-00";
  const d = new Date(`${hoje}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - (Number(periodo) - 1));
  return d.toISOString().slice(0, 10);
}

export type EtapaCalculada = Etapa & { total: number; porCampanha: { campanha: string; total: number }[] };

/** Total de cada etapa no período, com a divisão por campanha (maior primeiro). */
export function calcularFunil(
  funil: Funil,
  registros: Registro[],
  anuncios: AnuncioDia[],
  inicio: string,
  campanha: string | null,
): EtapaCalculada[] {
  return funil.etapas.map((e) => {
    const mapa = new Map<string, number>();
    if (e.fonte === "manual") {
      for (const r of registros)
        if (r.etapa_id === e.id && r.dia >= inicio) mapa.set(r.campanha, (mapa.get(r.campanha) ?? 0) + r.quantidade);
    } else {
      const campo = META_CAMPO[e.fonte];
      for (const a of anuncios) if (a.dia >= inicio) mapa.set(a.campanha, (mapa.get(a.campanha) ?? 0) + Number(a[campo]));
    }
    const porCampanha = [...mapa.entries()]
      .filter(([c, t]) => t > 0 && (!campanha || c === campanha))
      .map(([c, t]) => ({ campanha: c, total: t }))
      .sort((a, b) => b.total - a.total);
    return { ...e, porCampanha, total: porCampanha.reduce((s, x) => s + x.total, 0) };
  });
}

export function gastoNoPeriodo(anuncios: AnuncioDia[], inicio: string, campanha: string | null): number {
  return anuncios.filter((a) => a.dia >= inicio && (!campanha || a.campanha === campanha)).reduce((s, a) => s + Number(a.gasto), 0);
}

export function campanhasDe(funil: Funil, registros: Registro[], anuncios: AnuncioDia[]): string[] {
  const ids = new Set(funil.etapas.filter((e) => e.fonte === "manual").map((e) => e.id));
  const temMeta = funil.etapas.some((e) => e.fonte !== "manual");
  const s = new Set<string>();
  for (const r of registros) if (ids.has(r.etapa_id)) s.add(r.campanha);
  if (temMeta) for (const a of anuncios) s.add(a.campanha);
  return [...s].sort((a, b) => a.localeCompare(b, "pt-BR"));
}
