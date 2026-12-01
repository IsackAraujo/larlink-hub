"use client";

import { toggleAgentInterest } from "../../../actions";
import { useLang } from "@/components/produto/LangProvider";
import { useTransition } from "react";

export function AgentToggle({ slug, id, on }: { slug: string; id: string; on: boolean }) {
  const [pending, start] = useTransition();
  const { t } = useLang();
  return (
    <button
      type="button"
      className={`sbtn${on ? " on" : ""}`}
      aria-pressed={on}
      disabled={pending}
      onClick={() => start(() => toggleAgentInterest(slug, id))}
    >
      {on ? t("requested") : t("activate")}
    </button>
  );
}
