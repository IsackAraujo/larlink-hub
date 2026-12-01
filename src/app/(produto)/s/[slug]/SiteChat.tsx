"use client";

import { sendSiteLead } from "../../actions";
import { useLang } from "@/components/produto/LangProvider";
import { useRef, useState, type FormEvent } from "react";

type Msg = { who: "bot" | "me"; text: string };
type Step = "interesse" | "nome" | "contato" | "fim";

/** Atendimento do site: conversa curta que vira lead no painel da imobiliária. */
export function SiteChat({ slug, marca }: { slug: string; marca: string }) {
  const { t } = useLang();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const shown: Msg[] = [{ who: "bot", text: t("c1", { marca }) }, ...msgs];
  const [step, setStep] = useState<Step>("interesse");
  const [min, setMin] = useState(false);
  const data = useRef({ interesse: "", nome: "" });
  const box = useRef<HTMLDivElement>(null);

  function push(m: Msg) {
    setMsgs((l) => [...l, m]);
    setTimeout(() => box.current?.scrollTo({ top: box.current.scrollHeight }), 30);
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const input = e.currentTarget.elements.namedItem("msg") as HTMLInputElement;
    const trap = (e.currentTarget.elements.namedItem("site") as HTMLInputElement | null)?.value ?? "";
    const v = input.value.trim();
    if (!v || step === "fim") return;
    input.value = "";
    push({ who: "me", text: v });

    if (step === "interesse") {
      data.current.interesse = v;
      setStep("nome");
      setTimeout(() => push({ who: "bot", text: t("c2") }), 500);
    } else if (step === "nome") {
      data.current.nome = v;
      setStep("contato");
      setTimeout(() => push({ who: "bot", text: t("c3", { nome: v.split(" ")[0] ?? v }) }), 500);
    } else if (step === "contato") {
      if (v.replace(/\D/g, "").length < 8 && !v.includes("@")) {
        setTimeout(() => push({ who: "bot", text: t("c4") }), 400);
        return;
      }
      setStep("fim");
      const res = await sendSiteLead({ slug, nome: data.current.nome, contato: v, interesse: data.current.interesse, site: trap });
      push({
        who: "bot",
        text: res.ok ? t("c5") : t("c6"),
      });
      if (!res.ok) setStep("contato");
    }
  }

  return (
    <aside className={`chat${min ? " min" : ""}`} aria-label="Atendimento">
      <header>
        <span>{t("chatTitle", { marca })}</span>
        <button className="x" type="button" onClick={() => setMin((m) => !m)} aria-label={min ? "Abrir conversa" : "Minimizar"}>
          {min ? "+" : "–"}
        </button>
      </header>
      <div className="msgs" ref={box}>
        {shown.map((m, i) => (
          <div key={i} className={`m ${m.who}`}>
            {m.text}
          </div>
        ))}
      </div>
      <form onSubmit={submit} style={{ position: "relative" }}>
        <input name="msg" aria-label={t("chatPh")} placeholder={step === "fim" ? t("chatThanks") : t("chatPh")} disabled={step === "fim"} />
        <input name="site" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: -9999, width: 1, height: 1 }} />
        <button type="submit" disabled={step === "fim"}>
          {t("send")}
        </button>
      </form>
    </aside>
  );
}
