"use client";

import { createSite, searchAgencies, type Agency } from "../actions";
import { useLang } from "@/components/produto/LangProvider";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";

export function SearchFlow() {
  const { t } = useLang();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Agency[] | null>(null);
  const [error, setError] = useState<string>();
  const [searching, startSearch] = useTransition();
  const [creating, startCreate] = useTransition();

  function search(e: FormEvent) {
    e.preventDefault();
    if (q.trim().length < 2) return;
    setError(undefined);
    startSearch(async () => setResults(await searchAgencies(q)));
  }

  function choose(a: Agency) {
    startCreate(async () => {
      const res = await createSite(a);
      if (res.error || !res.slug) return setError(res.error);
      router.push(`/gerando/${res.slug}`);
    });
  }

  const typed: Agency = { nome: q.trim(), cidade: null, uf: null, instagram: null };
  const list = results && results.length > 0 ? results : results ? [typed] : null;

  return (
    <form className="flow gut" onSubmit={search} autoComplete="off">
      <div className="field">
        <label htmlFor="agency-name">{t("askLabel")}</label>
        <input
          id="agency-name"
          className="big"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setResults(null);
          }}
          placeholder={t("askPh")}
          maxLength={80}
          autoFocus
          required
        />
      </div>

      {list && (
        <div>
          <p className="rm">{results && results.length > 0 ? t("found") : t("notFound")}</p>
          <div className="results">
            {list.map((a) => (
              <button key={`${a.nome}-${a.cidade}`} type="button" className="result" disabled={creating} onClick={() => choose(a)}>
                <span>
                  <span className="rn">{a.nome}</span>
                  <br />
                  <span className="rm">{[a.cidade, a.uf, a.instagram].filter(Boolean).join(" · ") || "—"}</span>
                </span>
                <span className="rm">{t("itsThis")}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {error && <p className="err">{error}</p>}

      {!list && (
        <div>
          <button className="btn" type="submit" disabled={searching || q.trim().length < 2}>
            {searching ? t("searching") : t("search")}
          </button>
        </div>
      )}
    </form>
  );
}
