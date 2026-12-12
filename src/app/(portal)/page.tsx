import { FunnelCanvas } from "@/components/portal/FunnelCanvas";
import { TokenForm } from "@/components/portal/TokenForm";
import { portalDb } from "@/lib/portal/admin";
import type { AnuncioDia, Funil, Registro } from "@/lib/portal/funis";
import { hasPortalAccess, portalConfigured } from "@/lib/portal/token";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import "./portal.css";

export const metadata: Metadata = {
  title: { absolute: "Larlink" },
  robots: { index: false, follow: false },
};

const hojeSP = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());

export default async function PortalPage() {
  if (!(await hasPortalAccess())) return <TokenForm configured={portalConfigured()} />;

  const db = portalDb();
  if (!db) {
    return (
      <main className="portal flex items-center justify-center p-6">
        <p className="glass max-w-sm rounded-lg p-6 text-sm text-text-2">
          Falta a chave SUPABASE_SERVICE_ROLE_KEY nas variáveis da Vercel. Sem ela o portal não lê os funis.
        </p>
      </main>
    );
  }

  const [funisQ, etapasQ, registrosQ, anunciosQ] = await Promise.all([
    db.from("funis").select("id, nome, posicao").order("posicao"),
    db.from("funil_etapas").select("id, funil_id, nome, posicao, fonte").order("posicao"),
    db.from("funil_registros").select("etapa_id, campanha, dia, quantidade").limit(20000),
    db.from("anuncios").select("dia, campanha, gasto, impressoes, cliques, conversas").limit(20000),
  ]);

  const funis: Funil[] = (funisQ.data ?? []).map((f) => ({
    id: f.id,
    nome: f.nome,
    etapas: (etapasQ.data ?? [])
      .filter((e) => e.funil_id === f.id)
      .map((e) => ({ id: e.id, nome: e.nome, posicao: e.posicao, fonte: e.fonte })),
  }));

  // Soma os anúncios por dia e campanha: o navegador recebe só o necessário.
  const porDia = new Map<string, AnuncioDia>();
  for (const a of anunciosQ.data ?? []) {
    const k = `${a.dia}|${a.campanha}`;
    const cur = porDia.get(k) ?? { dia: a.dia, campanha: a.campanha, gasto: 0, impressoes: 0, cliques: 0, conversas: 0 };
    cur.gasto += Number(a.gasto);
    cur.impressoes += a.impressoes;
    cur.cliques += a.cliques;
    cur.conversas += a.conversas;
    porDia.set(k, cur);
  }
  const ultimoMeta = (anunciosQ.data ?? []).reduce((m, a) => (a.dia > m ? a.dia : m), "");

  const jar = await cookies();
  const zoom = Number(jar.get("portal-zoom")?.value);

  return (
    <FunnelCanvas
      zoomInicial={zoom >= 0.6 && zoom <= 1.6 ? zoom : 1}
      temaInicial={jar.get("portal-tema")?.value === "escuro" ? "escuro" : "claro"}
      funis={funis}
      registros={(registrosQ.data ?? []) as Registro[]}
      anuncios={[...porDia.values()]}
      hoje={hojeSP()}
      ultimoMeta={ultimoMeta || null}
      erro={Boolean(funisQ.error || etapasQ.error || registrosQ.error || anunciosQ.error)}
    />
  );
}
