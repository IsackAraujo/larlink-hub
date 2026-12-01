"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export type Agency = { nome: string; cidade: string | null; uf: string | null; instagram: string | null };

export async function searchAgencies(q: string): Promise<Agency[]> {
  const query = q.trim().slice(0, 80);
  if (query.length < 2) return [];
  const supabase = await createClient();
  const { data } = await supabase.rpc("buscar_imobiliarias", { p_q: query });
  return (data ?? []) as Agency[];
}

export async function createSite(a: Agency): Promise<{ slug?: string; error?: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("gerar_site", {
    p_nome: a.nome.slice(0, 80),
    p_cidade: a.cidade ?? undefined,
    p_uf: a.uf ?? undefined,
    p_instagram: a.instagram ?? undefined,
  });
  if (error || !data) return { error: "Não deu para montar agora. Tente de novo." };
  return { slug: data as string };
}

export async function sendSiteLead(input: { slug: string; nome: string; contato: string; interesse: string }) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("novo_lead_site", {
    p_slug: input.slug,
    p_nome: input.nome.slice(0, 80),
    p_contato: input.contato.slice(0, 80),
    p_interesse: input.interesse.slice(0, 500),
  });
  return { ok: !error };
}

export async function toggleAgentInterest(slug: string, agentId: string) {
  const supabase = await createClient();
  const { data: site } = await supabase.from("sites").select("agentes_interesse").eq("slug", slug).single();
  if (!site) return;
  const cur: string[] = site.agentes_interesse ?? [];
  const next = cur.includes(agentId) ? cur.filter((a) => a !== agentId) : [...cur, agentId];
  // RLS: só o dono do site consegue atualizar.
  await supabase.from("sites").update({ agentes_interesse: next }).eq("slug", slug);
  revalidatePath(`/s/${slug}/admin`);
}
