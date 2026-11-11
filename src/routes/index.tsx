import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { Activity, Loader2 } from "lucide-react";
import { fetchTokens } from "@/lib/dex";
import { useWatchlist } from "@/lib/watchlist";
import { usd } from "@/lib/format";
import { Watchlist } from "@/components/scope/Watchlist";
import { TokenDetail } from "@/components/scope/TokenDetail";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Memescope — Live Solana Memecoin Watchlist" },
      { name: "description", content: "Paste any Solana contract address to track price, market cap, chart, top holders, live trades and security in one watchlist." },
      { property: "og:title", content: "Memescope — Live Solana Memecoin Watchlist" },
      { property: "og:description", content: "Track Solana memecoins: price, MC, chart, holders, trades and rug checks." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { list, ready, add, remove } = useWatchlist();
  const [selected, setSelected] = useState<string | null>(null);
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

  const totals = useMemo(() => {
    const t = Object.values(q.data ?? {}).filter((x) => list.includes(x.mint));
    return { mc: t.reduce((a, x) => a + (x.best.marketCap ?? 0), 0), vol: t.reduce((a, x) => a + x.best.volume.h24, 0) };
  }, [q.data, list]);

  const token = selected ? q.data?.[selected] : undefined;

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <header className="flex items-center gap-6 border-b border-border px-4 py-2.5">
        <div className="flex items-center gap-2">
          <div className="glow grid h-7 w-7 place-items-center rounded-md bg-primary text-primary-foreground"><Activity className="h-4 w-4" /></div>
          <span className="text-base font-bold tracking-tight">Memescope</span>
        </div>
        <div className="num hidden gap-5 text-xs text-muted-foreground md:flex">
          <span>Tracked <b className="text-foreground">{list.length}</b></span>
          <span>Total MC <b className="text-foreground">{usd(totals.mc)}</b></span>
          <span>24h Vol <b className="text-foreground">{usd(totals.vol)}</b></span>
        </div>
        <div className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
          <span className={`h-2 w-2 rounded-full ${q.isError ? "bg-down" : "bg-up animate-pulse"}`} />
          {q.isError ? "Data delayed" : "Live · 10s"}
        </div>
      </header>
      <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[380px_1fr]">
        <div className="min-h-0 max-md:max-h-[45vh]">
          <Watchlist list={list} tokens={q.data} loading={q.isFetching && !q.data} selected={selected}
            onSelect={setSelected} onAdd={add} onRemove={remove} />
        </div>
        <main className="min-h-0">
          {token ? <TokenDetail key={token.mint} token={token} /> : (
            <div className="grid h-full place-items-center p-8 text-center text-sm text-muted-foreground">
              {!ready || (q.isLoading && list.length) ? <Loader2 className="h-5 w-5 animate-spin" /> :
                list.length === 0 ? "Paste a Solana contract address to start your watchlist." :
                q.data && selected && !q.data[selected] ? "No trading pair found for this address on DexScreener yet." : <Loader2 className="h-5 w-5 animate-spin" />}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
