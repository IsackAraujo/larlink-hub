"use client";

import { toggleAgentInterest } from "../../../actions";
import { useTransition } from "react";

export function AgentToggle({ slug, id, on }: { slug: string; id: string; on: boolean }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className={`sbtn${on ? " on" : ""}`}
      aria-pressed={on}
      disabled={pending}
      onClick={() => start(() => toggleAgentInterest(slug, id))}
    >
      {on ? "Pedido enviado" : "Ativar 7 dias grátis"}
    </button>
  );
}
