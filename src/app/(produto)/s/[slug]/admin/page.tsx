import { getOptionalHubUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminLogin } from "./AdminLogin";
import { AgentToggle } from "./AgentToggle";

export const metadata: Metadata = { title: { absolute: "Painel · Larlink" } };

const AGENTES = [
  ["atendimento", "Atendimento 24h", "Responde todo lead do site, do Instagram e do WhatsApp em segundos, com o seu estoque.", "Incluso"],
  ["qualificacao", "Qualificação e agenda", "Descobre o que o cliente quer, quanto pode pagar e marca a visita na agenda do corretor.", "R$ 290/mês"],
  ["follow-up", "Follow-up", "Retoma sozinho os leads que pararam de responder, no momento certo e no tom da casa.", "R$ 190/mês"],
  ["reativacao", "Reativação da base", "Conversa com os leads antigos do seu CRM e traz de volta quem voltou a procurar.", "R$ 390/mês"],
  ["anuncios", "Anúncios", "Cria e testa criativos dos seus imóveis no Meta, pausa o que não converte e escala o que vende.", "R$ 490/mês"],
  ["captacao", "Captação de imóveis", "Encontra proprietários anunciando sozinhos na sua região e oferece a sua imobiliária.", "R$ 390/mês"],
  ["relatorio", "Relatório do dono", "Toda segunda, os números da semana e o que fazer, no seu WhatsApp.", "R$ 90/mês"],
] as const;

const fmt = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

export default async function SiteAdminPage({ params }: PageProps<"/s/[slug]/admin">) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: base } = await supabase.from("sites").select("id, slug, nome").eq("slug", slug).maybeSingle();
  if (!base) notFound();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return <AdminLogin slug={base.slug} nome={base.nome} />;

  // O time da Larlink vê o painel sem virar dono do site.
  const hub = await getOptionalHubUser();
  const { data: isOwner } = hub ? { data: true } : await supabase.rpc("reivindicar_site", { p_slug: slug });
  if (!isOwner) {
    return (
      <main className="auth gut">
        <div className="box">
          <h1>Este painel já tem dono.</h1>
          <p className="rm">Você entrou como {user.email}. Se a {base.nome} é sua, fale com a Larlink.</p>
        </div>
      </main>
    );
  }

  const [{ data: site }, { data: leads, count }] = await Promise.all([
    supabase.from("sites").select("slug, nome, visitas, agentes_interesse").eq("slug", slug).single(),
    supabase
      .from("site_leads")
      .select("id, nome, contato, interesse, criado_em", { count: "exact" })
      .eq("site_id", base.id)
      .order("criado_em", { ascending: false })
      .limit(50),
  ]);
  const interesse: string[] = site?.agentes_interesse ?? [];
  const visitas = site?.visitas ?? 0;
  const total = count ?? 0;
  const conversao = visitas > 0 ? `${((total / visitas) * 100).toFixed(1).replace(".", ",")}%` : "—";

  return (
    <main className="adm gut">
      <section className="sec">
        <span className="live">Site e atendimento no ar · /s/{slug}</span>
        <h1 className="h">{base.nome} está no ar e atendendo.</h1>
        <div>
          <Link href={`/s/${slug}`} className="rm" style={{ textDecoration: "underline", textUnderlineOffset: 4 }}>
            Abrir o site
          </Link>
        </div>
      </section>

      <div className="nums">
        <div>
          <span className="n">{visitas.toLocaleString("pt-BR")}</span>
          <span className="l">Visitas no site</span>
        </div>
        <div>
          <span className="n">{total}</span>
          <span className="l">Leads pelo atendimento</span>
        </div>
        <div>
          <span className="n">{conversao}</span>
          <span className="l">Visitas que viraram lead</span>
        </div>
        <div>
          <span className="n">24h</span>
          <span className="l">Atendimento ligado</span>
        </div>
      </div>

      <section className="sec">
        <h2>Leads</h2>
        {total === 0 ? (
          <p className="rm">Nenhum lead ainda. Abra o seu site e converse com o atendimento para ver o primeiro chegar aqui.</p>
        ) : (
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Quando</th>
                  <th>Nome</th>
                  <th>Contato</th>
                  <th>Procura</th>
                </tr>
              </thead>
              <tbody>
                {(leads ?? []).map((l) => (
                  <tr key={l.id}>
                    <td className="t">{fmt.format(new Date(l.criado_em))}</td>
                    <td>{l.nome}</td>
                    <td style={{ whiteSpace: "nowrap" }}>{l.contato}</td>
                    <td>{l.interesse}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="sec">
        <h2>Agentes</h2>
        <p className="rm" style={{ margin: 0 }}>Cada agente começa com 7 dias grátis. Ative e a Larlink liga no seu site.</p>
        <div className="agents">
          {AGENTES.map(([id, nome, desc, preco]) => (
            <div className="ag" key={id}>
              <div>
                <div className="an">{nome}</div>
                <div className="ad">{desc}</div>
              </div>
              <div className="act">
                <span className="rm">{preco}</span>
                {id === "atendimento" ? (
                  <span className="sbtn on" style={{ display: "inline-flex", alignItems: "center" }}>Ativo</span>
                ) : (
                  <AgentToggle slug={slug} id={id} on={interesse.includes(id)} />
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
