import { OG_SIZE, ogCard } from "@/components/produto/ogCard";
import { ImageResponse } from "next/og";

export const alt = "Larlink: sua imobiliária rodando com IA em menos de um minuto";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    ogCard("Sua imobiliária rodando com IA em menos de um minuto.", "Site, painel e agentes que atendem às 2h47 da manhã.", "larlink"),
    size,
  );
}
