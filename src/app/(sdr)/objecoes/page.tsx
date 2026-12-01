import { NewObjectionForm } from "@/components/objecoes/NewObjectionForm";
import { ObjectionLibrary, type Objection } from "@/components/objecoes/ObjectionLibrary";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Objeções" };

export default async function PageObjecoes() {
  const user = await getCurrentUser();
  const supabase = await createClient();
  const { data } = await supabase
    .from("objecoes")
    .select("id, titulo, categoria, como_responder")
    .eq("ativa", true)
    .order("categoria")
    .order("titulo");

  return (
    <Page>
      <PageHeader title="Objeções" subtitle="O que o lead disse e como responder" />
      <ObjectionLibrary items={(data ?? []) as Objection[]} />
      {user.papel === "gestao" && (
        <Section title="Nova objeção">
          <NewObjectionForm />
        </Section>
      )}
    </Page>
  );
}
