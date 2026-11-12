import { Plus, Search, Trash2, ArrowUpDown, Loader2 } from "lucide-react";
import { useMemo, useState } from "react";
import type { Token } from "@/lib/dex";
import { isMint } from "@/lib/dex";
import { usd, price } from "@/lib/format";
import { cn } from "@/lib/utils";
import { TokenAvatar } from "./TokenAvatar";
import { Change } from "./Change";

type SortKey = "added" | "mc" | "vol" | "liq" | "h1" | "h24";
const SORTS: { k: SortKey; l: string }[] = [
  { k: "added", l: "Added" }, { k: "mc", l: "MC" }, { k: "vol", l: "Vol" },
  { k: "liq", l: "Liq" }, { k: "h1", l: "1h" }, { k: "h24", l: "24h" },
];

export function Watchlist(props: {
  list: string[]; tokens: Record<string, Token> | undefined; loading: boolean;
  selected: string | null; onSelect: (m: string) => void; onAdd: (m: string) => void; onRemove: (m: string) => void;
}) {
  const { list, tokens, loading, selected } = props;
  const [ca, setCa] = useState("");
  const [err, setErr] = useState("");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<SortKey>("added");

  const rows = useMemo(() => {
    let r = list.map((m, i) => ({ m, i, t: tokens?.[m] }));
    if (q) {
      const s = q.toLowerCase();
      r = r.filter((x) => x.m.toLowerCase().includes(s) || x.t?.best.baseToken.symbol.toLowerCase().includes(s) || x.t?.best.baseToken.name.toLowerCase().includes(s));
    }
    const val = (x: (typeof r)[number]) => {
      const p = x.t?.best;
      switch (sort) {
        case "mc": return p?.marketCap ?? p?.fdv ?? -1;
        case "vol": return p?.volume.h24 ?? -1;
        case "liq": return p?.liquidity?.usd ?? -1;
        case "h1": return p?.priceChange.h1 ?? -1e9;
        case "h24": return p?.priceChange.h24 ?? -1e9;
        default: return -x.i;
      }
    };
    return r.sort((a, b) => val(b) - val(a));
  }, [list, tokens, q, sort]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const v = ca.trim();
    if (!isMint(v)) return setErr("That doesn't look like a Solana contract address");
    if (list.includes(v)) { props.onSelect(v); setCa(""); return setErr(""); }
    props.onAdd(v); props.onSelect(v); setCa(""); setErr("");
  };

  return (
    <aside className="flex h-full min-h-0 flex-col border-r border-border bg-sidebar backdrop-blur-xl">
      <form onSubmit={submit} className="border-b border-border p-3">
        <div className="flex gap-2">
          <input
            value={ca} onChange={(e) => { setCa(e.target.value); setErr(""); }}
            placeholder="Paste contract address (CA)…"
            className="num min-w-0 flex-1 rounded-lg border border-input bg-muted px-3 py-2.5 transition focus:glow text-xs outline-none placeholder:font-sans placeholder:text-muted-foreground focus:border-primary"
          />
          <button type="submit" className="glow inline-flex items-center gap-1 rounded-lg bg-gradient-brand px-3 text-sm font-bold text-primary-foreground transition hover:brightness-110">
            <Plus className="h-4 w-4" /> Add
          </button>
        </div>
        {err && <p className="mt-2 text-xs text-down">{err}</p>}
      </form>

      <div className="flex items-center gap-2 border-b border-border px-3 py-2">
        <div className="relative flex-1">
          <Search className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter"
            className="w-full rounded-md bg-muted py-1.5 pl-7 pr-2 text-xs outline-none placeholder:text-muted-foreground" />
        </div>
        <div className="flex items-center gap-0.5 rounded-md bg-muted p-0.5">
          <ArrowUpDown className="mx-1 h-3 w-3 text-muted-foreground" />
          {SORTS.map((s) => (
            <button key={s.k} onClick={() => setSort(s.k)}
              className={cn("rounded px-1.5 py-1 text-[11px] font-medium", sort === s.k ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground")}>
              {s.l}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-[1fr_auto_auto] gap-2 px-3 py-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
        <span>Token · {list.length}</span><span className="w-20 text-right">MC / Liq</span><span className="w-14 text-right">1h / 24h</span>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {rows.length === 0 && (
          <p className="px-4 py-10 text-center text-sm text-muted-foreground">
            {list.length ? "No match." : "Your watchlist is empty. Paste a token's contract address above."}
          </p>
        )}
        {rows.map(({ m, t }) => {
          const p = t?.best;
          return (
            <div key={m} onClick={() => props.onSelect(m)}
              className={cn("group grid cursor-pointer grid-cols-[1fr_auto_auto] items-center gap-2 border-l-2 px-3 py-2.5 transition-colors hover:bg-accent/60",
                selected === m ? "border-primary bg-gradient-to-r from-primary/15 to-transparent" : "border-transparent")}>
              <div className="flex min-w-0 items-center gap-2.5">
                <TokenAvatar src={p?.info?.imageUrl} symbol={p?.baseToken.symbol ?? "?"} className="h-9 w-9 rounded-full" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-semibold">{p?.baseToken.symbol ?? (loading ? "Loading…" : "Not found")}</span>
                    <button onClick={(e) => { e.stopPropagation(); props.onRemove(m); }}
                      className="opacity-0 transition group-hover:opacity-100" aria-label="Remove">
                      <Trash2 className="h-3 w-3 text-muted-foreground hover:text-down" />
                    </button>
                  </div>
                  <div className="num truncate text-[11px] text-muted-foreground">{p ? price(p.priceUsd) : `${m.slice(0, 6)}…`}</div>
                </div>
              </div>
              <div className="num w-20 text-right text-xs">
                <div>{usd(p?.marketCap ?? p?.fdv)}</div>
                <div className="text-muted-foreground">{usd(p?.liquidity?.usd)}</div>
              </div>
              <div className="w-14 text-right text-xs">
                {!t && loading ? <Loader2 className="ml-auto h-3 w-3 animate-spin text-muted-foreground" /> : (
                  <><div><Change v={p?.priceChange.h1} /></div><div><Change v={p?.priceChange.h24} /></div></>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
