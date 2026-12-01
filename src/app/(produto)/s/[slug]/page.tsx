import { createClient } from "@/lib/supabase/server";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteChat } from "./SiteChat";

async function load(slug: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("sites").select("slug, nome, cidade, uf").eq("slug", slug).maybeSingle();
  return { supabase, site: data };
}

export async function generateMetadata({ params }: PageProps<"/s/[slug]">): Promise<Metadata> {
  const { site } = await load((await params).slug);
  return { title: { absolute: site ? site.nome : "Larlink" } };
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
      <div style={{ height: 72 }} />
      <div className="urlbar gut">
        <span className="u mono">
          larlink-hub.vercel.app/s/<b>{site.slug}</b>
        </span>
        <Link href={`/s/${site.slug}/admin`} style={{ textDecoration: "underline", textUnderlineOffset: 4 }}>
          Painel da imobiliária
        </Link>
      </div>
      <main className="site">
        <div className="nav gut">
          <span className="brand">{site.nome}</span>
          {lugar && <span>{lugar}</span>}
        </div>
        <section className="hero gut">
          <h1>Encontre seu próximo imóvel com a {marca}.</h1>
          <p className="sub">
            Atendimento em segundos, a qualquer hora. Conte o que você procura no chat e um corretor te chama no WhatsApp com
            as opções.
          </p>
        </section>
        <section className="stock gut">
          <p>
            Os imóveis da {site.nome} aparecem aqui assim que conectarmos o portal ou o CRM de vocês. Enquanto isso, o
            atendimento já recebe e organiza todos os contatos.
          </p>
        </section>
      </main>
      <SiteChat slug={site.slug} marca={marca} />
    </>
  );
}
