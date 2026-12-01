import { OG_SIZE, ogCard } from "@/components/produto/ogCard";
import { createClient } from "@/lib/supabase/server";
import { ImageResponse } from "next/og";

export const alt = "Imobiliária no ar com atendimento 24h";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("sites").select("nome, cidade, uf").eq("slug", slug).maybeSingle();
  const nome = data?.nome ?? "Sua imobiliária";
  const lugar = [data?.cidade, data?.uf].filter(Boolean).join(", ");
  return new ImageResponse(
    ogCard(nome, "Atendimento em segundos, a qualquer hora.", lugar ? `${lugar} · feito com Larlink` : "feito com Larlink"),
    size,
  );
}
