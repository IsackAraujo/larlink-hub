"use client";

import { addObjection } from "@/app/(sdr)/objecoes/actions";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { GlassCard } from "@/components/ui/GlassCard";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/Toast";
import { useRef, useState, useTransition } from "react";
import { CATEGORIA_LABEL } from "./ObjectionLibrary";

export function NewObjectionForm() {
  const toast = useToast();
  const ref = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  return (
    <GlassCard>
      <form
        ref={ref}
        className="flex flex-col gap-4"
        action={(fd) =>
          start(async () => {
            const res = await addObjection(fd);
            if (res.error) return setError(res.error);
            setError(undefined);
            ref.current?.reset();
            toast("Objeção adicionada.");
          })
        }
      >
        <div className="grid gap-4 md:grid-cols-[2fr_1fr]">
          <Field label="O que o lead diz">
            <Input name="titulo" placeholder="Ex.: Já tenho site" required />
          </Field>
          <Field label="Categoria">
            <Select name="categoria" defaultValue="outro">
              {Object.entries(CATEGORIA_LABEL).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="Como responder" error={error}>
          <Textarea name="como_responder" rows={3} required />
        </Field>
        <div>
          <Button type="submit" disabled={pending}>
            {pending ? "Salvando…" : "Adicionar objeção"}
          </Button>
        </div>
      </form>
    </GlassCard>
  );
}
