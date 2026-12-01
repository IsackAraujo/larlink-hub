import { BetaBadge } from "@/components/ui/BetaBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { GlassCard } from "@/components/ui/GlassCard";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { Stat } from "@/components/ui/Stat";
import { createClient } from "@/lib/supabase/server";
import { Globe } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Sites" };

const AGENTE_NOME: Record<string, string> = {
  qualificacao: "Qualificação e agenda",
  "follow-up": "Follow-up",
  reativacao: "Reativação da base",
  anuncios: "Anúncios",
  captacao: "Captação de imóveis",
  relatorio: "Relatório do dono",
};

const fmt = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

export default async function SitesPage() {
  const supabase = await createClient();
  const [{ data: sites }, { data: leads }] = await Promise.all([
    supabase
      .from("sites")
      .select("id, slug, nome, cidade, uf, visitas, owner_email, agentes_interesse, criado_em")
      .order("criado_em", { ascending: false }),
    supabase
      .from("site_leads")
      .select("id, site_id, nome, contato, interesse, criado_em")
      .order("criado_em", { ascending: false })
      .limit(30),
  ]);

  const lista = sites ?? [];
  const porSite = new Map<string, number>();
  for (const l of leads ?? []) porSite.set(l.site_id, (porSite.get(l.site_id) ?? 0) + 1);
  const nomeSite = new Map(lista.map((s) => [s.id, s.nome]));
  const pedidos = lista.filter((s) => (s.agentes_interesse ?? []).length > 0);
  const comDono = lista.filter((s) => s.owner_email).length;

  return (
    <Page>
      <PageHeader title="Sites" subtitle="O produto novo, visto de dentro" aside={<BetaBadge />} />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Sites gerados" value={lista.length} sheen />
        <Stat label="Com dono no painel" value={comDono} />
        <Stat label="Leads nos sites" value={(leads ?? []).length} />
        <Stat label="Pedidos de agente" value={pedidos.length} />
      </div>

      <Section title="Pedidos de agente" count={pedidos.length}>
        {pedidos.length === 0 ? (
          <GlassCard>
            <p className="text-sm text-text-2">
              Quando uma imobiliária tocar em “Ativar 7 dias grátis” no painel dela, o pedido aparece aqui com o e-mail de
              quem pediu. É lead quente: responda no mesmo dia.
            </p>
          </GlassCard>
        ) : (
          <div className="flex flex-col gap-3">
            {pedidos.map((s) => (
              <GlassCard key={s.id} className="flex flex-col gap-1">
                <p className="font-semibold text-text">{s.nome}</p>
                <p className="text-sm text-text-2">
                  {(s.agentes_interesse ?? []).map((a: string) => AGENTE_NOME[a] ?? a).join(", ")}
                </p>
                <p className="text-sm text-text">
                  {s.owner_email ? (
                    <a className="underline underline-offset-4" href={`mailto:${s.owner_email}`}>
                      {s.owner_email}
                    </a>
                  ) : (
                    "Sem e-mail"
                  )}
                </p>
              </GlassCard>
            ))}
          </div>
        )}
      </Section>

      <Section title="Sites" count={lista.length}>
        {lista.length === 0 ? (
          <GlassCard>
            <EmptyState icon={Globe} title="Nenhum site gerado ainda" description="Os sites aparecem aqui quando alguém usa o “Me surpreenda” na landing." />
          </GlassCard>
        ) : (
          <GlassCard className="overflow-x-auto p-0 md:p-0">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-text-3">
                  <th className="px-4 py-3 font-normal">Imobiliária</th>
                  <th className="px-4 py-3 text-right font-normal">Visitas</th>
                  <th className="px-4 py-3 text-right font-normal">Leads</th>
                  <th className="px-4 py-3 font-normal">Dono</th>
                  <th className="px-4 py-3 font-normal">Criado</th>
                </tr>
              </thead>
              <tbody>
                {lista.map((s) => (
                  <tr key={s.id} className="border-t border-line">
                    <td className="px-4 py-3">
                      <a href={`/s/${s.slug}`} target="_blank" rel="noopener noreferrer" className="font-medium text-text underline-offset-4 hover:underline">
                        {s.nome}
                      </a>
                      <div className="text-xs text-text-3">{[s.cidade, s.uf].filter(Boolean).join(", ") || `/s/${s.slug}`}</div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{s.visitas}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{porSite.get(s.id) ?? 0}</td>
                    <td className="px-4 py-3 text-text-2">{s.owner_email ?? "—"}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-text-2">{fmt.format(new Date(s.criado_em))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </GlassCard>
        )}
      </Section>

      <Section title="Últimos leads dos sites" count={(leads ?? []).length}>
        {(leads ?? []).length === 0 ? (
          <GlassCard>
            <p className="text-sm text-text-2">Nenhum lead ainda.</p>
          </GlassCard>
        ) : (
          <div className="flex flex-col gap-2">
            {(leads ?? []).map((l) => (
              <GlassCard key={l.id} className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium text-text">
                    {l.nome} <span className="font-normal text-text-2">· {nomeSite.get(l.site_id)}</span>
                  </p>
                  <p className="text-sm text-text-2">{l.interesse}</p>
                </div>
                <div className="text-right text-sm">
                  <p className="text-text">{l.contato}</p>
                  <p className="text-text-3">{fmt.format(new Date(l.criado_em))}</p>
                </div>
              </GlassCard>
            ))}
          </div>
        )}
      </Section>
    </Page>
  );
}
