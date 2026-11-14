import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { Hexagon, LayoutPanelLeft, Loader2, Orbit } from "lucide-react";
import { fetchTokens, type Token } from "@/lib/dex";
import { useWatchlist } from "@/lib/watchlist";
import { usd, pct } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Watchlist } from "../components/scope/Watchlist";
import { TokenDetail } from "@/components/scope/TokenDetail";
import { Bubbles } from "@/components/scope/Bubbles";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Digdeepit — Live Solana Memecoin Watchlist" },
      { name: "description", content: "Paste any Solana contract address to track price, market cap, pro charts, bubble map, top holders, live trades and security." },
      { property: "og:title", content: "Digdeepit — Live Solana Memecoin Watchlist" },
      { property: "og:description", content: "Track Solana memecoins: price, MC, interactive charts, bubbles, holders, trades and rug checks." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Ticker({ tokens, onSelect }: { tokens: Token[]; onSelect: (m: string) => void }) {
  if (!tokens.length) return null;
  const items = [...tokens, ...tokens];
  return (
    <div className="relative overflow-hidden border-b border-border [mask-image:linear-gradient(90deg,transparent,black_6%,black_94%,transparent)]">
      <div className="flex w-max animate-[marquee_40s_linear_infinite] gap-6 py-1.5 hover:[animation-play-state:paused]">
        {items.map((t, i) => {
          const c = t.best.priceChange.h24 ?? 0;
          return (
            <button key={i} onClick={() => onSelect(t.mint)} className="num flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-foreground">
              {t.best.info?.imageUrl && <img src={t.best.info.imageUrl} alt="" className="h-4 w-4 rounded-full" />}
              <b className="text-foreground">{t.best.baseToken.symbol}</b>
              <span>{usd(t.best.marketCap)}</span>
              <span className={c >= 0 ? "text-up" : "text-down"}>{pct(c)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Index() {
  const { list, ready, add, remove } = useWatchlist();
  const [selected, setSelected] = useState<string | null>(null);
  const [view, setView] = useState<"terminal" | "bubbles">("bubbles");
  const key = useMemo(() => [...list].sort().join(","), [list]);

  const q = useQuery({
    queryKey: ["tokens", key],
    queryFn: () => fetchTokens(list),
    enabled: ready && list.length > 0,
    refetchInterval: 10_000,
    placeholderData: (prev) => prev,
  });

  useEffect(() => {
    if (ready && (!selected || !list.includes(selected))) setSelected(list[0] ?? null);
  }, [ready, list, selected]);

  const tracked = useMemo(() => list.map((m) => q.data?.[m]).filter(Boolean) as Token[], [q.data, list]);
  const totals = useMemo(() => {
    const mc = tracked.reduce((a, x) => a + (x.best.marketCap ?? 0), 0);
    const vol = tracked.reduce((a, x) => a + x.best.volume.h24, 0);
    const greens = tracked.filter((x) => (x.best.priceChange.h24 ?? 0) >= 0).length;
    return { mc, vol, greens };
  }, [tracked]);

  const token = selected ? q.data?.[selected] : undefined;
  const pick = (m: string) => { setSelected(m); setView("terminal"); };

  return (
    <div className="space-bg flex h-screen flex-col overflow-hidden">
      <header className="flex items-center gap-6 border-b border-border px-4 py-2.5 backdrop-blur-xl">
        <div className="flex items-center gap-2.5">
          <div className="glow relative grid h-8 w-8 place-items-center rounded-xl bg-gradient-brand text-primary-foreground">
            <Hexagon className="h-4 w-4" strokeWidth={2.5} />
          </div>
          <span className="font-display text-lg font-extrabold">Dig<span className="text-gradient">deepit</span></span>
        </div>
        <div className="flex rounded-xl bg-muted p-1">
          {([["terminal", "Terminal", LayoutPanelLeft], ["bubbles", "Bubbles", Orbit]] as const).map(([k, l, I]) => (
            <button key={k} onClick={() => setView(k)}
              className={cn("flex items-center gap-1.5 rounded-lg px-3 py-1 font-display text-[11px] transition", view === k ? "bg-gradient-brand text-primary-foreground glow" : "text-muted-foreground hover:text-foreground")}>
              <I className="h-3.5 w-3.5" />{l}
            </button>
          ))}
        </div>
        <div className="num hidden gap-5 text-[11px] text-muted-foreground lg:flex">
          <span>TRACKED <b className="text-foreground">{list.length}</b></span>
          <span>TOTAL MC <b className="text-foreground">{usd(totals.mc)}</b></span>
          <span>24H VOL <b className="text-foreground">{usd(totals.vol)}</b></span>
          <span>GREEN <b className="text-up">{totals.greens}</b>/<b className="text-down">{tracked.length - totals.greens}</b></span>
        </div>
        <div className="num ml-auto flex items-center gap-2 rounded-full border border-border px-3 py-1 text-[11px] text-muted-foreground">
          <span className={cn("h-2 w-2 rounded-full", q.isError ? "bg-down" : "animate-pulse bg-up shadow-[0_0_8px_var(--up)]")} />
          {q.isError ? "DATA DELAYED" : "LIVE · 10s"}
        </div>
      </header>
      <Ticker tokens={tracked} onSelect={pick} />
      <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[360px_1fr]">
        <div className="min-h-0 max-md:max-h-[45vh]">
          <Watchlist list={list} tokens={q.data} loading={q.isFetching && !q.data} selected={selected}
            onSelect={pick} onAdd={add} onRemove={remove} />
        </div>
        <main className="min-h-0">
          {view === "bubbles" ? (
            <div className="h-full p-4"><Bubbles tokens={tracked} onSelect={pick} selected={selected} /></div>
          ) : token ? <TokenDetail key={token.mint} token={token} /> : (
            <div className="grid h-full place-items-center p-8 text-center text-sm text-muted-foreground">
              {!ready || (q.isLoading && list.length) ? <Loader2 className="h-5 w-5 animate-spin text-primary" /> :
                list.length === 0 ? "Paste a Solana contract address to start your watchlist." :
                q.data && selected && !q.data[selected] ? "No trading pair found for this address yet." : <Loader2 className="h-5 w-5 animate-spin text-primary" />}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
