"use client";

import { createFunnel, deleteFunnel, leavePortal, saveRecord } from "@/app/(portal)/actions";
import { cn } from "@/lib/cn";
import {
  calcularFunil,
  campanhasDe,
  desde,
  gastoNoPeriodo,
  type AnuncioDia,
  type Funil,
  type Periodo,
  type Registro,
} from "@/lib/portal/funis";
import { LogOut, Minus, Moon, Plus, Sun, X } from "lucide-react";
import { useEffect, useMemo, useState, useTransition, type ReactNode } from "react";

const n = (v: number) => Math.round(v).toLocaleString("pt-BR");
const brl = (v: number) => `R$ ${v.toLocaleString("pt-BR", { maximumFractionDigits: v < 10 ? 2 : 0 })}`;
const ZOOM_MIN = 0.6;
const ZOOM_MAX = 1.6;

type Props = {
  funis: Funil[];
  registros: Registro[];
  anuncios: AnuncioDia[];
  hoje: string;
  ultimoMeta: string | null;
  erro: boolean;
  zoomInicial: number;
  temaInicial: "claro" | "escuro";
};

/** Tela única do portal: o funil no meio de um canvas pontilhado, controles flutuando embaixo. */
export function FunnelCanvas({ funis, registros, anuncios, hoje, ultimoMeta, erro, zoomInicial, temaInicial }: Props) {
  const [funilId, setFunilId] = useState(funis[0]?.id ?? "");
  const [periodo, setPeriodo] = useState<Periodo>("30");
  const [campanha, setCampanha] = useState<string | null>(null);
  const [etapaSel, setEtapaSel] = useState(0);
  const [zoom, setZoom] = useState(zoomInicial);
  const [tema, setTema] = useState<"claro" | "escuro">(temaInicial);
  const [aberto, setAberto] = useState<"registrar" | "novo" | null>(null);

  // Preferências em cookie comum, para o servidor já desenhar no tamanho e no tema certos.
  useEffect(() => {
    document.cookie = `portal-zoom=${zoom}; path=/; max-age=31536000; samesite=lax`;
  }, [zoom]);
  useEffect(() => {
    document.cookie = `portal-tema=${tema}; path=/; max-age=31536000; samesite=lax`;
  }, [tema]);

  // Ctrl/Cmd + roda do mouse aproxima e afasta.
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      setZoom((z) => clampZoom(z - Math.sign(e.deltaY) * 0.1));
    };
    window.addEventListener("wheel", onWheel, { passive: false });
    return () => window.removeEventListener("wheel", onWheel);
  }, []);

  const funil = funis.find((f) => f.id === funilId) ?? funis[0];
  const inicio = desde(hoje, periodo);
  const etapas = useMemo(
    () => (funil ? calcularFunil(funil, registros, anuncios, inicio, campanha) : []),
    [funil, registros, anuncios, inicio, campanha],
  );
  const campanhas = useMemo(() => (funil ? campanhasDe(funil, registros, anuncios) : []), [funil, registros, anuncios]);
  const temMeta = funil?.etapas.some((e) => e.fonte !== "manual") ?? false;
  const gasto = temMeta ? gastoNoPeriodo(anuncios, inicio, campanha) : 0;
  const max = Math.max(1, ...etapas.map((e) => e.total));
  const largura = (t: number) => Math.max(0.14, Math.sqrt(t / max));
  const sel = etapas[Math.min(etapaSel, etapas.length - 1)];

  const trocarFunil = (id: string) => {
    setFunilId(id);
    setCampanha(null);
    setEtapaSel(0);
  };

  return (
    <main className="portal" data-tema={tema}>
      <div className="absolute top-5 left-5 flex items-center gap-2 select-none">
        <span className="flex size-8 items-center justify-center rounded-md bg-[#2b3e5a] text-xs font-semibold text-white">L</span>
        <span className="text-[15px] font-semibold tracking-[-0.01em] text-text">
          larlink<span className="text-sun">.</span>
        </span>
      </div>

      <div className="absolute inset-0 overflow-auto pb-32">
        <div className="flex min-h-full items-center justify-center px-4 py-20">
          <div className="portal-zoom flex origin-center flex-col items-center gap-6 lg:flex-row lg:items-start" style={{ transform: `scale(${zoom})` }}>
            {!funil ? (
              <p className="glass rounded-lg p-6 text-sm text-text-2">Nenhum funil ainda. Crie o primeiro no botão +.</p>
            ) : (
              <>
                <section aria-label={`Funil ${funil.nome}`} className="flex w-[min(92vw,600px)] flex-col items-center">
                  <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-text">{funil.nome}</h1>
                  <p className="mb-5 text-sm text-text-2">
                    {periodo === "tudo" ? "Todo o período" : `Últimos ${periodo} dias`}
                    {campanha ? ` · ${campanha}` : " · todas as campanhas"}
                    {temMeta && gasto > 0 ? ` · ${brl(gasto)} em anúncios` : ""}
                  </p>
                  <ol className="flex w-full flex-col">
                    {etapas.map((e, i) => {
                      const top = largura(e.total);
                      const bottom = i < etapas.length - 1 ? largura(etapas[i + 1].total) : top * 0.82;
                      const lt = ((1 - top) / 2) * 100;
                      const lb = ((1 - bottom) / 2) * 100;
                      const prev = etapas[i - 1];
                      const pct = prev && prev.total > 0 ? (e.total / prev.total) * 100 : null;
                      return (
                        <li key={e.id} className="relative">
                          {pct !== null && (
                            <span className="absolute -top-2.5 right-0 z-10 translate-x-full pl-3 font-mono text-xs tabular-nums text-text-3">
                              {pct.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => setEtapaSel(i)}
                            aria-pressed={i === etapaSel}
                            className="portal-stage group relative block h-[76px] w-full"
                            data-ativo={i === etapaSel}
                            style={{ clipPath: `polygon(${lt}% 0, ${100 - lt}% 0, ${100 - lb}% 100%, ${lb}% 100%)` }}
                          >
                            <span className="sr-only">{`${e.nome}: ${n(e.total)}`}</span>
                          </button>
                          <div aria-hidden className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                            <span className="font-mono text-[22px] font-medium tabular-nums leading-none text-text">{n(e.total)}</span>
                            <span className="mt-1 text-xs font-medium text-text-2">{e.nome}</span>
                          </div>
                          <div className="mx-auto h-px w-1/2 bg-line" />
                        </li>
                      );
                    })}
                  </ol>
                  {temMeta && (
                    <p className="mt-4 text-xs text-text-3">
                      {ultimoMeta ? `Números do Meta até ${ultimoMeta.slice(8, 10)}/${ultimoMeta.slice(5, 7)}.` : "Os números do Meta ainda não chegaram."}
                    </p>
                  )}
                </section>

                {sel && (
                  <aside className="glass w-[min(92vw,280px)] rounded-lg p-5">
                    <p className="text-xs font-medium uppercase tracking-[0.06em] text-text-2">
                      {etapaSel === 0 ? "Entraram por campanha" : `${sel.nome} por campanha`}
                    </p>
                    {sel.porCampanha.length === 0 ? (
                      <p className="mt-3 text-sm text-text-3">Nada nesta etapa no período.</p>
                    ) : (
                      <ul className="mt-3 flex flex-col gap-2.5">
                        {sel.porCampanha.slice(0, 8).map((c) => (
                          <li key={c.campanha} className="flex flex-col gap-1">
                            <div className="flex justify-between gap-3 text-sm">
                              <button type="button" onClick={() => setCampanha(c.campanha)} className="truncate text-left text-text hover:underline">
                                {c.campanha}
                              </button>
                              <span className="font-mono tabular-nums text-text-2">{n(c.total)}</span>
                            </div>
                            <div className="h-1 overflow-hidden rounded-pill bg-line">
                              <div className="h-full rounded-pill bg-sun" style={{ width: `${(c.total / sel.total) * 100}%` }} />
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                    {temMeta && gasto > 0 && sel.total > 0 && (
                      <p className="mt-4 border-t border-line pt-3 text-sm text-text-2">
                        Custo por pessoa nesta etapa: <span className="font-mono text-text">{brl(gasto / sel.total)}</span>
                      </p>
                    )}
                  </aside>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {erro && (
        <p role="alert" className="glass absolute top-5 right-5 rounded-md px-3 py-2 text-sm text-err">
          Parte dos números não carregou. Recarregue a página.
        </p>
      )}

      <nav aria-label="Controles do funil" className="glass-strong absolute bottom-5 left-1/2 flex max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-pill p-1.5">
        {funis.map((f) => (
          <Pill key={f.id} active={f.id === funil?.id} onClick={() => trocarFunil(f.id)}>
            {f.nome}
          </Pill>
        ))}
        <IconBtn label="Novo funil" onClick={() => setAberto("novo")}>
          <Plus size={16} />
        </IconBtn>
        <Sep />
        <select
          aria-label="Período"
          value={periodo}
          onChange={(e) => setPeriodo(e.target.value as Periodo)}
          className="h-9 rounded-pill bg-transparent px-2 text-sm text-text outline-none"
        >
          <option value="7">7 dias</option>
          <option value="30">30 dias</option>
          <option value="tudo">Tudo</option>
        </select>
        <select
          aria-label="Campanha"
          value={campanha ?? ""}
          onChange={(e) => setCampanha(e.target.value || null)}
          className="h-9 max-w-40 rounded-pill bg-transparent px-2 text-sm text-text outline-none"
        >
          <option value="">Todas as campanhas</option>
          {campanhas.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <Sep />
        <IconBtn label="Diminuir" onClick={() => setZoom((z) => clampZoom(z - 0.1))}>
          <Minus size={16} />
        </IconBtn>
        <button type="button" onClick={() => setZoom(1)} className="w-11 font-mono text-xs tabular-nums text-text-2" title="Tamanho original">
          {Math.round(zoom * 100)}%
        </button>
        <IconBtn label="Aumentar" onClick={() => setZoom((z) => clampZoom(z + 0.1))}>
          <Plus size={16} />
        </IconBtn>
        <IconBtn label={tema === "claro" ? "Tema escuro" : "Tema claro"} onClick={() => setTema((t) => (t === "claro" ? "escuro" : "claro"))}>
          {tema === "claro" ? <Moon size={16} /> : <Sun size={16} />}
        </IconBtn>
        <Sep />
        {funil && (
          <button
            type="button"
            onClick={() => setAberto("registrar")}
            className="h-9 shrink-0 rounded-pill bg-[#2b3e5a] px-4 text-sm font-medium text-white"
          >
            Registrar
          </button>
        )}
        <form action={leavePortal}>
          <IconBtn label="Sair" type="submit">
            <LogOut size={16} />
          </IconBtn>
        </form>
      </nav>

      {aberto === "registrar" && funil && (
        <RegisterDialog funil={funil} campanhas={campanhas} hoje={hoje} onClose={() => setAberto(null)} />
      )}
      {aberto === "novo" && (
        <NewFunnelDialog
          atual={funil}
          onClose={() => setAberto(null)}
          onCreated={(id) => {
            setAberto(null);
            trocarFunil(id);
          }}
          onDeleted={() => {
            setAberto(null);
            setFunilId(funis.find((f) => f.id !== funil?.id)?.id ?? "");
          }}
        />
      )}
    </main>
  );
}

const clampZoom = (z: number) => Math.round(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z)) * 10) / 10;

function Pill({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "h-9 shrink-0 rounded-pill px-3.5 text-sm font-medium transition-colors duration-150",
        active ? "bg-ceramic text-text shadow-1" : "text-text-2 hover:text-text",
      )}
    >
      {children}
    </button>
  );
}

function IconBtn({ label, onClick, type = "button", children }: { label: string; onClick?: () => void; type?: "button" | "submit"; children: ReactNode }) {
  return (
    <button type={type} onClick={onClick} aria-label={label} title={label} className="flex size-9 shrink-0 items-center justify-center rounded-pill text-text-2 hover:bg-glass hover:text-text">
      {children}
    </button>
  );
}

const Sep = () => <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-line" />;

function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="absolute inset-0 z-40 flex items-end justify-center bg-black/10 p-3 md:items-center" onClick={onClose}>
      <div role="dialog" aria-modal aria-label={title} onClick={(e) => e.stopPropagation()} className="glass-strong w-full max-w-md rounded-xl p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-[17px] font-semibold text-text">{title}</h2>
          <button type="button" aria-label="Fechar" onClick={onClose} className="flex size-9 items-center justify-center rounded-pill text-text-2 hover:bg-glass">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

const field = "h-11 w-full rounded-md border border-line bg-glass-strong px-3 text-base text-text outline-none focus:border-ink/40";

function RegisterDialog({ funil, campanhas, hoje, onClose }: { funil: Funil; campanhas: string[]; hoje: string; onClose: () => void }) {
  const manuais = funil.etapas.filter((e) => e.fonte === "manual");
  const [msg, setMsg] = useState<{ erro?: string; ok?: string }>({});
  const [pending, start] = useTransition();
  if (!manuais.length)
    return (
      <Dialog title="Registrar" onClose={onClose}>
        <p className="text-sm text-text-2">Todas as etapas deste funil vêm do Meta. Não há o que registrar à mão.</p>
      </Dialog>
    );
  return (
    <Dialog title={`Registrar em ${funil.nome}`} onClose={onClose}>
      <form
        className="flex flex-col gap-3"
        action={(fd) =>
          start(async () => {
            const r = await saveRecord({
              etapaId: String(fd.get("etapa")),
              campanha: String(fd.get("campanha") ?? ""),
              dia: String(fd.get("dia")),
              quantidade: Number(fd.get("quantidade")),
            });
            setMsg(r.error ? { erro: r.error } : { ok: r.ok });
          })
        }
      >
        <label className="flex flex-col gap-1.5 text-sm font-medium text-text">
          Etapa
          <select name="etapa" className={field}>
            {manuais.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nome}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium text-text">
          Campanha
          <input name="campanha" list="portal-campanhas" placeholder="ex.: Visitas Pato Branco" maxLength={60} className={field} />
          <datalist id="portal-campanhas">
            {campanhas.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1.5 text-sm font-medium text-text">
            Dia
            <input name="dia" type="date" defaultValue={hoje} required className={field} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium text-text">
            Pessoas
            <input name="quantidade" type="number" min={0} step={1} inputMode="numeric" required className={field} />
          </label>
        </div>
        <p className="text-xs text-text-3">Registrar de novo a mesma etapa, campanha e dia substitui o número.</p>
        <button type="submit" disabled={pending} className="h-11 rounded-pill bg-[#2b3e5a] text-[15px] font-medium text-white disabled:opacity-50">
          {pending ? "Salvando…" : "Salvar"}
        </button>
        {msg.erro && <p role="alert" className="text-sm text-err">{msg.erro}</p>}
        {msg.ok && <p role="status" className="text-sm text-ok">{msg.ok}</p>}
      </form>
    </Dialog>
  );
}

function NewFunnelDialog({
  atual,
  onClose,
  onCreated,
  onDeleted,
}: {
  atual?: Funil;
  onClose: () => void;
  onCreated: (id: string) => void;
  onDeleted: () => void;
}) {
  const [erro, setErro] = useState<string>();
  const [certeza, setCerteza] = useState(false);
  const [pending, start] = useTransition();
  return (
    <Dialog title="Novo funil" onClose={onClose}>
      <form
        className="flex flex-col gap-3"
        action={(fd) =>
          start(async () => {
            const r = await createFunnel({
              nome: String(fd.get("nome") ?? ""),
              etapas: String(fd.get("etapas") ?? "").split("\n"),
              comMeta: fd.get("meta") === "on",
            });
            if (r.error) setErro(r.error);
            else if (r.ok) onCreated(r.ok);
          })
        }
      >
        <label className="flex flex-col gap-1.5 text-sm font-medium text-text">
          Nome
          <input name="nome" required maxLength={60} placeholder="ex.: Visitas presenciais" className={field} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium text-text">
          Etapas, uma por linha
          <textarea
            name="etapas"
            rows={5}
            placeholder={"Visitados\nReunião\nTeste\nCliente"}
            className="w-full rounded-md border border-line bg-glass-strong px-3 py-2.5 text-base text-text outline-none focus:border-ink/40"
          />
        </label>
        <label className="flex min-h-11 items-center gap-3 text-sm text-text">
          <input type="checkbox" name="meta" className="size-5" />
          Começar com os números do Meta (viram, clicaram, chamaram)
        </label>
        <button type="submit" disabled={pending} className="h-11 rounded-pill bg-[#2b3e5a] text-[15px] font-medium text-white disabled:opacity-50">
          {pending ? "Criando…" : "Criar funil"}
        </button>
        {erro && <p role="alert" className="text-sm text-err">{erro}</p>}
      </form>
      {atual && (
        <div className="mt-5 border-t border-line pt-4">
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              if (!certeza) return setCerteza(true);
              start(async () => {
                const r = await deleteFunnel(atual.id);
                if (r.error) setErro(r.error);
                else onDeleted();
              });
            }}
            className="text-sm text-err"
          >
            {certeza ? `Confirmar: apagar “${atual.nome}” e seus registros` : `Apagar o funil “${atual.nome}”`}
          </button>
        </div>
      )}
    </Dialog>
  );
}
