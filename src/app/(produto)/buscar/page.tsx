import type { Metadata } from "next";
import { SearchFlow } from "./SearchFlow";

export const metadata: Metadata = { title: { absolute: "Larlink · sua imobiliária" } };

export default function BuscarPage() {
  return <SearchFlow />;
}
