import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import { Building } from "./Building";

export default async function GerandoPage({ params }: PageProps<"/gerando/[slug]">) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: site } = await supabase.from("sites").select("slug, nome, instagram").eq("slug", slug).maybeSingle();
  if (!site) notFound();
  return <Building slug={site.slug} nome={site.nome} instagram={site.instagram} />;
}
