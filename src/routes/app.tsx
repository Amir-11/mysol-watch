import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { Hexagon, LayoutPanelLeft, List, Loader2, Orbit } from "lucide-react";
import { fetchTokens, type Token } from "@/lib/dex";
import { useWatchlist } from "@/lib/watchlist";
import { usd, pct } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Watchlist } from "../components/scope/Watchlist";
import { TokenDetail } from "@/components/scope/TokenDetail";
import { Bubbles } from "@/components/scope/Bubbles";
import { AccountControl } from "@/components/scope/AccountControl";
import { Button } from "@/components/ui/button";
import { PinnedPrices } from "@/components/scope/PinnedPrices";
import { filterFavoriteTokens, toggleFavorite } from "@/lib/favorites";

export const Route = createFileRoute("/app")({
  head: () => ({
    meta: [
      { title: "Digdeepit Terminal — Your Solana Watchlist" },
      { name: "description", content: "Paste any Solana contract address to track price, market cap, pro charts, bubble map, top holders, live trades and security." },
      { property: "og:title", content: "Digdeepit Terminal — Your Solana Watchlist" },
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
  const { list, ready, add, remove, saving, error, retry, user } = useWatchlist();
  const [favorites, setFavorites] = useState<string[]>([]);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  useEffect(() => { setFavorites([]); setFavoritesOnly(false); }, [user?.id]);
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
  const activeFavorites = useMemo(() => favorites.filter((mint) => list.includes(mint)), [favorites, list]);
  const bubbleTokens = useMemo(() => filterFavoriteTokens(tracked, activeFavorites, favoritesOnly), [tracked, activeFavorites, favoritesOnly]);
  const totals = useMemo(() => {
    const mc = tracked.reduce((a, x) => a + (x.best.marketCap ?? 0), 0);
    const vol = tracked.reduce((a, x) => a + x.best.volume.h24, 0);
    const greens = tracked.filter((x) => (x.best.priceChange.h24 ?? 0) >= 0).length;
    return { mc, vol, greens };
  }, [tracked]);

  const token = selected ? q.data?.[selected] : undefined;
  const [mobilePane, setMobilePane] = useState<"list" | "bubbles" | "terminal">("bubbles");
  const pick = (m: string) => { setSelected(m); setView("terminal"); setMobilePane("terminal"); };
  const go = (p: "list" | "bubbles" | "terminal") => { setMobilePane(p); if (p !== "list") setView(p); };

  return (
    <div className="space-bg flex h-[100dvh] flex-col overflow-hidden">
      <header className="flex items-center gap-3 border-b border-border px-3 py-2 backdrop-blur-xl md:gap-6 md:px-4 md:py-2.5">
        <Link to="/" aria-label="Digdeepit home" className="flex shrink-0 items-center gap-2.5">
          <div className="glow relative grid h-8 w-8 place-items-center rounded-xl bg-gradient-brand text-primary-foreground">
            <Hexagon className="h-4 w-4" strokeWidth={2.5} />
          </div>
          <span className="font-display text-lg font-extrabold">Dig<span className="text-gradient">deepit</span></span>
        </Link>
        <div className="hidden rounded-xl bg-muted p-1 md:flex">
          {([["terminal", "Terminal", LayoutPanelLeft], ["bubbles", "Bubbles", Orbit]] as const).map(([k, l, I]) => (
            <button key={k} onClick={() => setView(k)}
              className={cn("flex items-center gap-1.5 rounded-lg px-3 py-1 font-display text-[11px] transition", view === k ? "bg-gradient-brand text-primary-foreground glow" : "text-muted-foreground hover:text-foreground")}>
              <I className="h-3.5 w-3.5" />{l}
            </button>
          ))}
        </div>
        <div className="hidden md:block"><PinnedPrices /></div>
        <div className="num hidden gap-5 text-[11px] text-muted-foreground 2xl:flex">
          <span>TRACKED <b className="text-foreground">{list.length}</b></span>
          <span>TOTAL MC <b className="text-foreground">{usd(totals.mc)}</b></span>
          <span>24H VOL <b className="text-foreground">{usd(totals.vol)}</b></span>
          <span>GREEN <b className="text-up">{totals.greens}</b>/<b className="text-down">{tracked.length - totals.greens}</b></span>
        </div>
        <div className="num ml-auto hidden items-center gap-2 rounded-full border border-border px-3 py-1 text-[11px] text-muted-foreground sm:flex">
          <span className={cn("h-2 w-2 rounded-full", q.isError ? "bg-down" : "animate-pulse bg-up shadow-[0_0_8px_var(--up)]")} />
          {q.isError ? "DATA DELAYED" : "LIVE · 10s"}
        </div>
        <div className="max-sm:ml-auto"><AccountControl /></div>
      </header>
      {error && <div role="alert" className="flex items-center justify-between gap-3 border-b border-border bg-destructive/10 px-4 py-2 text-xs text-down"><span>{error}</span><Button variant="outline" size="sm" onClick={retry}>Retry</Button></div>}
      <div className="hidden md:block"><Ticker tokens={tracked} onSelect={pick} /></div>
      <div className="border-b border-border px-3 py-1.5 md:hidden"><PinnedPrices /></div>
      <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[380px_1fr]">
        <div className={cn("min-h-0", mobilePane !== "list" && "max-md:hidden")}>
          <Watchlist list={list} tokens={q.data} loading={q.isFetching && !q.data} selected={selected}
            favorites={activeFavorites} onToggleFavorite={(mint) => setFavorites((current) => toggleFavorite(current, mint))}
            onSelect={pick} onAdd={(mint) => { void add(mint); }} onRemove={(mint) => { void remove(mint); }} disabled={!ready || saving} />
        </div>
        <main className={cn("min-h-0 overflow-y-auto", mobilePane === "list" && "max-md:hidden")}>
          {view === "bubbles" ? (
            <div className="h-full p-2 md:p-4"><Bubbles tokens={bubbleTokens} onSelect={pick} selected={selected} favoritesOnly={favoritesOnly} favoriteCount={activeFavorites.length} onFavoritesFilterChange={setFavoritesOnly} favorites={activeFavorites} onToggleFavorite={(mint) => setFavorites((current) => toggleFavorite(current, mint))} /></div>
          ) : token ? <TokenDetail key={token.mint} token={token} /> : (
            <div className="grid h-full place-items-center p-8 text-center text-sm text-muted-foreground">
              {!ready || (q.isLoading && list.length) ? <Loader2 className="h-5 w-5 animate-spin text-primary" /> :
                list.length === 0 ? "Paste a Solana contract address to start your watchlist." :
                q.data && selected && !q.data[selected] ? "No trading pair found for this address yet." : <Loader2 className="h-5 w-5 animate-spin text-primary" />}
            </div>
          )}
        </main>
      </div>
      <nav aria-label="Sections" className="grid grid-cols-3 border-t border-border bg-sidebar/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
        {([["list", "Watchlist", List], ["bubbles", "Bubbles", Orbit], ["terminal", "Coin", LayoutPanelLeft]] as const).map(([k, l, I]) => (
          <button key={k} onClick={() => go(k)} aria-current={mobilePane === k ? "page" : undefined}
            className={cn("flex flex-col items-center gap-0.5 py-2.5 font-display text-[10px] uppercase tracking-wider transition", mobilePane === k ? "text-primary" : "text-muted-foreground")}>
            <I className={cn("h-5 w-5", mobilePane === k && "drop-shadow-[0_0_6px_var(--primary)]")} />{l}
          </button>
        ))}
      </nav>
    </div>
  );
}
