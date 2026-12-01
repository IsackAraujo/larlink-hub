"use client";

import { sendSiteLead } from "../../actions";
import { useRef, useState, type FormEvent } from "react";

type Msg = { who: "bot" | "me"; text: string };
type Step = "interesse" | "nome" | "contato" | "fim";

/** Atendimento do site: conversa curta que vira lead no painel da imobiliária. */
export function SiteChat({ slug, marca }: { slug: string; marca: string }) {
  const [msgs, setMsgs] = useState<Msg[]>([
    { who: "bot", text: `Oi! Aqui é o atendimento da ${marca}. O que você está procurando? Comprar, alugar ou investir?` },
  ]);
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
    const v = input.value.trim();
    if (!v || step === "fim") return;
    input.value = "";
    push({ who: "me", text: v });

    if (step === "interesse") {
      data.current.interesse = v;
      setStep("nome");
      setTimeout(() => push({ who: "bot", text: "Perfeito. Como você se chama?" }), 500);
    } else if (step === "nome") {
      data.current.nome = v;
      setStep("contato");
      setTimeout(() => push({ who: "bot", text: `Prazer, ${v.split(" ")[0]}! Qual seu WhatsApp para um corretor te mandar as opções?` }), 500);
    } else if (step === "contato") {
      if (v.replace(/\D/g, "").length < 8 && !v.includes("@")) {
        setTimeout(() => push({ who: "bot", text: "Pode me passar o WhatsApp com DDD? Ex.: 49 99999-0000" }), 400);
        return;
      }
      setStep("fim");
      const res = await sendSiteLead({ slug, nome: data.current.nome, contato: v, interesse: data.current.interesse });
      push({
        who: "bot",
        text: res.ok
          ? "Anotado! Um corretor vai te chamar no WhatsApp em instantes com as opções."
          : "Tive um problema para registrar agora. Pode tentar de novo em um minuto?",
      });
      if (!res.ok) setStep("contato");
    }
  }

  return (
    <aside className={`chat${min ? " min" : ""}`} aria-label="Atendimento">
      <header>
        <span>{marca} · atendimento 24h</span>
        <button className="x" type="button" onClick={() => setMin((m) => !m)} aria-label={min ? "Abrir conversa" : "Minimizar"}>
          {min ? "+" : "–"}
        </button>
      </header>
      <div className="msgs" ref={box}>
        {msgs.map((m, i) => (
          <div key={i} className={`m ${m.who}`}>
            {m.text}
          </div>
        ))}
      </div>
      <form onSubmit={submit}>
        <input name="msg" aria-label="Mensagem" placeholder={step === "fim" ? "Obrigado!" : "Escreva sua mensagem"} disabled={step === "fim"} />
        <button type="submit" disabled={step === "fim"}>
          Enviar
        </button>
      </form>
    </aside>
  );
}
