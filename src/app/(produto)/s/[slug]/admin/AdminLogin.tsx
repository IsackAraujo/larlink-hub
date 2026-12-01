"use client";

import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export function AdminLogin({ slug, nome }: { slug: string; nome: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);

  async function google() {
    setError(undefined);
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${location.origin}/auth/callback?next=/s/${slug}/admin` },
    });
    if (error) setError("O login com Google ainda não foi ativado. Use e-mail e senha por enquanto.");
  }

  async function withEmail(e: FormEvent) {
    e.preventDefault();
    if (senha.length < 8) return setError("A senha precisa ter pelo menos 8 caracteres.");
    setLoading(true);
    setError(undefined);
    const supabase = createClient();
    const creds = { email: email.trim().toLowerCase(), password: senha };
    let { error } = await supabase.auth.signInWithPassword(creds);
    if (error?.message.toLowerCase().includes("invalid login")) {
      const signUp = await supabase.auth.signUp(creds);
      error = signUp.error ?? (signUp.data.session ? null : { message: "confirm" } as typeof error);
    }
    setLoading(false);
    if (error) {
      return setError(
        error.message === "confirm"
          ? "Conta criada, mas falta liberar o acesso. Fale com a Larlink."
          : "E-mail ou senha incorretos.",
      );
    }
    router.refresh();
  }

  return (
    <main className="auth gut">
      <div className="box">
        <h1>Seu painel está pronto.</h1>
        <p className="rm" style={{ margin: "0 0 10px" }}>
          {nome} · /s/{slug}
        </p>
        <button className="opt" type="button" onClick={google}>
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="currentColor" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3zM12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22zM6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 0 0 0 9.2L6.4 14zM12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.4L6.4 10C7.2 7.7 9.4 5.9 12 5.9z" />
          </svg>
          Entrar com Google
        </button>
        <div className="or">ou</div>
        <form onSubmit={withEmail} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <label className="rm" htmlFor="adm-email">E-mail</label>
          <input id="adm-email" className="inp" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <label className="rm" htmlFor="adm-senha">Senha (crie uma se for o primeiro acesso)</label>
          <input id="adm-senha" className="inp" type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} required />
          <button className="btn" type="submit" disabled={loading} style={{ marginTop: 6 }}>
            {loading ? "Entrando…" : "Entrar"}
          </button>
        </form>
        {error && <p className="err" role="alert">{error}</p>}
      </div>
    </main>
  );
}
