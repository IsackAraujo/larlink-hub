"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

/** Cota por visitante (IP) numa janela de tempo. Os tetos gerais ficam no banco. */
async function allow(acao: string, max: number, segundos: number) {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0]?.trim() || h.get("x-real-ip") || "sem-ip";
  const supabase = await createClient();
  const { data } = await supabase.rpc("consumir_cota", { p_chave: `${acao}:${ip}`, p_max: max, p_seg: segundos });
  return data === true;
}

const LIMITE = "Muitas tentativas seguidas. Espere alguns minutos e tente de novo.";

export type Agency = { nome: string; cidade: string | null; uf: string | null; instagram: string | null };

export async function searchAgencies(q: string): Promise<Agency[]> {
  const query = q.trim().slice(0, 80);
  if (query.length < 2) return [];
  if (!(await allow("busca", 40, 600))) return [];
  const supabase = await createClient();
  const { data } = await supabase.rpc("buscar_imobiliarias", { p_q: query });
  return (data ?? []) as Agency[];
}

export async function createSite(a: Agency): Promise<{ slug?: string; error?: string }> {
  if (!(await allow("gerar", 6, 3600))) return { error: LIMITE };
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

export async function sendSiteLead(input: { slug: string; nome: string; contato: string; interesse: string; site?: string }) {
  // "site" é um campo invisível: só robô preenche. Fingimos sucesso e não gravamos.
  if (input.site) return { ok: true };
  if (!(await allow("lead", 8, 3600))) return { ok: false };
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
