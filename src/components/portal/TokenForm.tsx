"use client";

import { enterPortal } from "@/app/(portal)/actions";
import { Button } from "@/components/ui/Button";
import { useActionState } from "react";

/** Tela de entrada: só um campo de token, no centro. */
export function TokenForm({ configured }: { configured: boolean }) {
  const [state, action, pending] = useActionState(enterPortal, undefined);
  return (
    <main className="portal flex items-center justify-center p-6">
      <form action={action} className="glass-strong flex w-full max-w-sm flex-col gap-5 rounded-xl p-7">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-md bg-ink text-sm font-semibold text-white">L</span>
          <span className="text-lg font-semibold tracking-[-0.01em] text-text">
            larlink<span className="text-sun">.</span>
          </span>
        </div>
        <label className="flex flex-col gap-2">
          <span className="text-sm font-medium text-text">Token de acesso</span>
          <input
            name="token"
            type="password"
            autoComplete="current-password"
            required
            minLength={32}
            disabled={!configured}
            className="h-12 w-full rounded-md border border-line bg-glass-strong px-3.5 font-mono text-base text-text outline-none focus:border-ink/40 focus:shadow-[0_0_0_4px_var(--sun-soft)]"
          />
        </label>
        <Button type="submit" block disabled={pending || !configured}>
          {pending ? "Conferindo…" : "Entrar"}
        </Button>
        {!configured && <p className="text-sm text-text-2">O token ainda não foi configurado na Vercel.</p>}
        {state?.error && (
          <p role="alert" className="text-sm text-err">
            {state.error}
          </p>
        )}
      </form>
    </main>
  );
}
