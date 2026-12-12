"use server";

import { portalDb } from "@/lib/portal/admin";
import { PORTAL_COOKIE, PORTAL_MAX_AGE, cookieValue, hasPortalAccess, portalConfigured, tokenMatches } from "@/lib/portal/token";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

type Result = { error?: string; ok?: string };

export async function enterPortal(_: Result | undefined, fd: FormData): Promise<Result> {
  if (!portalConfigured()) return { error: "O portal ainda não tem token configurado na Vercel." };
  const token = String(fd.get("token") ?? "");
  if (!tokenMatches(token)) {
    await new Promise((r) => setTimeout(r, 800)); // freia tentativas repetidas
    return { error: "Token não confere." };
  }
  (await cookies()).set(PORTAL_COOKIE, cookieValue(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: PORTAL_MAX_AGE,
  });
  revalidatePath("/");
  return {};
}

export async function leavePortal(): Promise<void> {
  (await cookies()).delete(PORTAL_COOKIE);
  revalidatePath("/");
}

async function guard() {
  if (!(await hasPortalAccess())) return { error: "Sessão expirada. Entre com o token de novo." } as const;
  const db = portalDb();
  if (!db) return { error: "Falta a chave do Supabase na Vercel." } as const;
  return { db } as const;
}

const dia = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);

export async function saveRecord(input: { etapaId: string; campanha: string; dia: string; quantidade: number }): Promise<Result> {
  const g = await guard();
  if ("error" in g) return g;
  const campanha = input.campanha.trim().slice(0, 60) || "Sem campanha";
  const d = dia(input.dia);
  const q = Math.round(Number(input.quantidade));
  if (!d || !Number.isFinite(q) || q < 0) return { error: "Confira a data e a quantidade." };
  const { data: etapa } = await g.db.from("funil_etapas").select("fonte").eq("id", input.etapaId).maybeSingle();
  if (!etapa || etapa.fonte !== "manual") return { error: "Essa etapa vem do Meta e não aceita registro manual." };
  const { error } = await g.db
    .from("funil_registros")
    .upsert(
      { etapa_id: input.etapaId, campanha, dia: d, quantidade: q, atualizado_em: new Date().toISOString() },
      { onConflict: "etapa_id,campanha,dia" },
    );
  if (error) return { error: "Não deu para salvar agora." };
  revalidatePath("/");
  return { ok: "Registrado." };
}

export async function createFunnel(input: { nome: string; etapas: string[]; comMeta: boolean }): Promise<Result> {
  const g = await guard();
  if ("error" in g) return g;
  const nome = input.nome.trim().slice(0, 60);
  const manuais = input.etapas.map((e) => e.trim().slice(0, 40)).filter(Boolean);
  const etapas = [
    ...(input.comMeta
      ? [
          { nome: "Viram o anúncio", fonte: "meta_impressoes" },
          { nome: "Clicaram", fonte: "meta_cliques" },
          { nome: "Chamaram no WhatsApp", fonte: "meta_conversas" },
        ]
      : []),
    ...manuais.map((n) => ({ nome: n, fonte: "manual" })),
  ];
  if (!nome) return { error: "Dê um nome ao funil." };
  if (etapas.length < 2 || etapas.length > 10) return { error: "Um funil precisa de 2 a 10 etapas." };
  const { count } = await g.db.from("funis").select("id", { count: "exact", head: true });
  const { data: funil, error } = await g.db.from("funis").insert({ nome, posicao: count ?? 0 }).select("id").single();
  if (error || !funil) return { error: "Não deu para criar agora." };
  const { error: e2 } = await g.db
    .from("funil_etapas")
    .insert(etapas.map((e, i) => ({ funil_id: funil.id, posicao: i, nome: e.nome, fonte: e.fonte })));
  if (e2) {
    await g.db.from("funis").delete().eq("id", funil.id);
    return { error: "Não deu para criar agora." };
  }
  revalidatePath("/");
  return { ok: funil.id };
}

export async function deleteFunnel(id: string): Promise<Result> {
  const g = await guard();
  if ("error" in g) return g;
  const { error } = await g.db.from("funis").delete().eq("id", id);
  if (error) return { error: "Não deu para apagar agora." };
  revalidatePath("/");
  return {};
}
