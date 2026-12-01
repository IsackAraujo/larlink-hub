"use server";

import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

const CATEGORIAS = ["preco", "timing", "confianca", "produto", "concorrente", "outro"] as const;

export async function addObjection(formData: FormData): Promise<{ error?: string }> {
  await requireRole("gestao");
  const titulo = String(formData.get("titulo") ?? "").trim();
  const categoria = String(formData.get("categoria") ?? "outro");
  const como = String(formData.get("como_responder") ?? "").trim();
  if (!titulo || !como) return { error: "Preencha a objeção e como responder." };
  if (!CATEGORIAS.includes(categoria as (typeof CATEGORIAS)[number])) return { error: "Categoria inválida." };
  const supabase = await createClient();
  const { error } = await supabase.from("objecoes").insert({ titulo, categoria, como_responder: como });
  if (error) return { error: "Não deu para salvar agora." };
  revalidatePath("/objecoes");
  return {};
}
