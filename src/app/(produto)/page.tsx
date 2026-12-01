import { Landing } from "@/components/produto/Landing";
import { Mirror } from "@/components/produto/Mirror";
import { getOptionalHubUser, homeFor } from "@/lib/auth";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: { absolute: "Larlink" },
  description: "Sua imobiliária rodando com IA em menos de um minuto.",
};

/** Raiz: time do Hub cai na sua tela; o resto do mundo vê a landing do produto. */
export default async function Home() {
  const user = await getOptionalHubUser();
  if (user) redirect(homeFor(user.papel));
  return (
    <Landing
      mirrors={{
        monolith: <Mirror name="monolith" />,
        corridor: <Mirror name="corridor" ratio="4/5" />,
        chrome: <Mirror name="chrome" />,
        facade: <Mirror name="facade" ratio="3/4" />,
      }}
    />
  );
}
