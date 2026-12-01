import { getOptionalHubUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminLogin } from "./AdminLogin";
import { AgentToggle } from "./AgentToggle";
import { T } from "@/components/produto/LangProvider";

export const metadata: Metadata = { title: { absolute: "Painel · Larlink" } };

const AGENTES: [string, number | null][] = [
  ["atendimento", null],
  ["qualificacao", 290],
  ["follow-up", 190],
  ["reativacao", 390],
  ["anuncios", 490],
  ["captacao", 390],
  ["relatorio", 90],
];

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
          <h1>
            <T k="ownedT" />
          </h1>
          <p className="rm">
            <T k="ownedB" vars={{ email: user.email ?? "", nome: base.nome }} />
          </p>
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
        <span className="live">
          <T k="onAir" vars={{ slug }} />
        </span>
        <h1 className="h">
          <T k="admTitle" vars={{ nome: base.nome }} />
        </h1>
        <div>
          <Link href={`/s/${slug}`} className="rm" style={{ textDecoration: "underline", textUnderlineOffset: 4 }}>
            <T k="openSite" />
          </Link>
        </div>
      </section>

      <div className="nums">
        <div>
          <span className="n">{visitas.toLocaleString("pt-BR")}</span>
          <span className="l">
            <T k="visits" />
          </span>
        </div>
        <div>
          <span className="n">{total}</span>
          <span className="l">
            <T k="leadsN" />
          </span>
        </div>
        <div>
          <span className="n">{conversao}</span>
          <span className="l">
            <T k="conv" />
          </span>
        </div>
        <div>
          <span className="n">24h</span>
          <span className="l">
            <T k="on24" />
          </span>
        </div>
      </div>

      <section className="sec">
        <h2>
          <T k="leadsH" />
        </h2>
        {total === 0 ? (
          <p className="rm">
            <T k="noLeads" />
          </p>
        ) : (
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>
                    <T k="thWhen" />
                  </th>
                  <th>
                    <T k="thName" />
                  </th>
                  <th>
                    <T k="thContact" />
                  </th>
                  <th>
                    <T k="thWants" />
                  </th>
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
        <h2>
          <T k="agentsH" />
        </h2>
        <p className="rm" style={{ margin: 0 }}>
          <T k="agentsNote" />
        </p>
        <div className="agents">
          {AGENTES.map(([id, preco]) => (
            <div className="ag" key={id}>
              <div>
                <div className="an">
                  <T k={`a_${id}`} />
                </div>
                <div className="ad">
                  <T k={`d_${id}`} />
                </div>
              </div>
              <div className="act">
                <span className="rm">
                  {preco === null ? <T k="included" /> : <>R$ {preco}<T k="perMonth" /></>}
                </span>
                {id === "atendimento" ? (
                  <span className="sbtn on" style={{ display: "inline-flex", alignItems: "center" }}>
                    <T k="active" />
                  </span>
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
