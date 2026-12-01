import { createClient } from "@/lib/supabase/server";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteChat } from "./SiteChat";
import { T } from "@/components/produto/LangProvider";

async function load(slug: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("sites").select("slug, nome, cidade, uf").eq("slug", slug).maybeSingle();
  return { supabase, site: data };
}

export async function generateMetadata({ params }: PageProps<"/s/[slug]">): Promise<Metadata> {
  const { site } = await load((await params).slug);
  return {
    title: { absolute: site ? site.nome : "Larlink" },
    description: site ? `${site.nome}: atendimento em segundos, a qualquer hora.` : undefined,
  };
}

export default async function SitePage({ params }: PageProps<"/s/[slug]">) {
  const { slug } = await params;
  const { supabase, site } = await load(slug);
  if (!site) notFound();
  await supabase.rpc("registrar_visita", { p_slug: slug });

  const marca = site.nome.split(" ")[0] ?? site.nome;
  const lugar = [site.cidade, site.uf].filter(Boolean).join(", ");

  return (
    <>
      <div style={{ height: "var(--head)" }} />
      <div className="urlbar gut">
        <span className="u mono">
          larlink-hub.vercel.app/s/<b>{site.slug}</b>
        </span>
        <Link href={`/s/${site.slug}/admin`} style={{ textDecoration: "underline", textUnderlineOffset: 4 }}>
          <T k="adminLink" />
        </Link>
      </div>
      <main className="site">
        <div className="nav gut">
          <span className="brand">{site.nome}</span>
          {lugar && <span>{lugar}</span>}
        </div>
        <section className="hero gut">
          <h1>
            <T k="siteH1" vars={{ marca }} />
          </h1>
          <p className="sub">
            <T k="siteSub" />
          </p>
        </section>
        <section className="stock gut">
          <p>
            <T k="siteStock" vars={{ nome: site.nome }} />
          </p>
        </section>
      </main>
      <SiteChat slug={site.slug} marca={marca} />
    </>
  );
}
