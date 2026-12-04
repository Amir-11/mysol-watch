import { useMemo, useState, type FormEvent } from "react";
import { motion } from "motion/react";
import { useQuery } from "@tanstack/react-query";
import { getOhlcv } from "@/lib/market.functions";
import { athMarketCap } from "@/lib/bubble-info";
import { Loader2, Plus, Search, Star, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isMint, type Token } from "@/lib/dex";
import { short, usd } from "@/lib/format";
import { cn } from "@/lib/utils";
import { TokenAvatar } from "./TokenAvatar";

type WatchlistProps = {
  list: string[];
  tokens: Record<string, Token> | undefined;
  loading: boolean;
  selected: string | null;
  onSelect: (mint: string) => void;
  onAdd: (mint: string) => void;
  onRemove: (mint: string) => void;
  disabled?: boolean;
  favorites?: string[];
  onToggleFavorite?: (mint: string) => void;
};

function AthCell({ token }: { token: Token }) {
  const pair = token.best;
  const q = useQuery({
    queryKey: ["ath", pair.pairAddress],
    queryFn: () => getOhlcv({ data: { pair: pair.pairAddress, tf: "1d" } }),
    staleTime: 10 * 60_000,
  });
  const ath = q.data ? athMarketCap(q.data.map((c) => c.high), Number(pair.priceUsd), pair.marketCap) : null;
  const off = ath && pair.marketCap ? (pair.marketCap / ath - 1) * 100 : null;
  return (
    <span className="flex min-w-0 flex-wrap items-baseline justify-end gap-x-2 gap-y-0.5">
      <span className="num text-xs font-semibold text-foreground">{q.isLoading ? "…" : ath ? usd(ath) : "—"}</span>
      {off != null && <span className="num text-[10px] font-normal text-muted-foreground">{off > -0.5 ? "at ATH" : `${off.toFixed(0)}%`}</span>}
    </span>
  );
}

export function Watchlist({ list, tokens, loading, selected, onSelect, onAdd, onRemove, disabled = false, favorites = [], onToggleFavorite }: WatchlistProps) {
  const [address, setAddress] = useState("");
  const [filter, setFilter] = useState("");
  const [error, setError] = useState<string | null>(null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const mint = address.trim();
    if (!isMint(mint)) return setError("Enter a valid Solana contract address.");
    if (list.includes(mint)) return setError("This coin is already in your watchlist.");
    onAdd(mint);
    setAddress("");
    setError(null);
  }

  const shown = useMemo(() => {
    const f = filter.trim().toLowerCase();
    if (!f) return list;
    return list.filter((m) => {
      const p = tokens?.[m]?.best;
      return m.toLowerCase().includes(f) || p?.baseToken.symbol.toLowerCase().includes(f) || p?.baseToken.name.toLowerCase().includes(f);
    });
  }, [filter, list, tokens]);

  return (
    <section aria-label="Coin watchlist" className="flex h-full min-h-0 flex-col bg-sidebar/60 backdrop-blur-xl md:border-r md:border-border">
      <div className="space-y-3 border-b border-border p-3 md:p-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            <span className="pulse-ring h-1.5 w-1.5 rounded-full bg-primary" />Watchlist
            <span className="num rounded-full bg-primary/15 px-1.5 text-[10px] text-primary">{list.length}</span>
          </h2>
        </div>
        <form onSubmit={submit}>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
            <Input
              aria-label="Solana contract address"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "watchlist-address-error" : undefined}
              placeholder="Paste contract address…"
              autoComplete="off"
              spellCheck={false}
              value={address}
              onChange={(e) => { setAddress(e.target.value); setError(null); }}
              className="num h-10 min-w-0 text-sm md:h-9 md:text-xs"
            />
            <Button type="submit" size="icon" aria-label="Add coin" title="Add coin" disabled={disabled || !address.trim()} className="glow h-10 w-10 shrink-0 md:h-9 md:w-9">
              <Plus />
            </Button>
          </div>
          {error && <p id="watchlist-address-error" role="alert" className="mt-1.5 text-xs text-down">{error}</p>}
        </form>
        {list.length > 4 && (
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input aria-label="Filter coins" placeholder="Filter" value={filter} onChange={(e) => setFilter(e.target.value)}
              className="h-8 w-full rounded-md border border-border bg-background/40 pl-8 pr-2 text-xs outline-none focus:border-primary/60" />
          </div>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {list.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-muted-foreground">Paste a contract address above to start tracking.</p>
        ) : (
          <ul className="divide-y divide-border/60">
            {shown.map((mint, index) => {
              const token = tokens?.[mint];
              const pair = token?.best;
              const name = pair?.baseToken.symbol ?? short(mint);
              const active = selected === mint;
              return (
                <motion.li key={mint} layout initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: Math.min(index, 10) * 0.03 }}
                  className={cn("group relative grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-2 px-4 py-3 transition-colors hover:bg-primary/5", active && "bg-primary/10")}>
                  {active && <motion.span layoutId="watchlist-active-bar" aria-hidden className="absolute inset-y-0 left-0 w-0.5 bg-primary shadow-[0_0_10px_var(--primary)]" />}
                  <Button variant="ghost" type="button" aria-label={`Select ${name}`} aria-pressed={active} onClick={() => onSelect(mint)}
                    className="h-auto min-w-0 justify-start gap-3 rounded-none p-0 text-left hover:bg-transparent">
                      <TokenAvatar src={pair?.info?.imageUrl} symbol={pair?.baseToken.symbol ?? "?"} className="h-10 w-10 shrink-0 ring-1 ring-border" />
                      <span className="min-w-0 flex-1">
                        <span title={pair?.baseToken.name} className="block truncate font-display text-sm font-semibold leading-5">{pair?.baseToken.name ?? name}</span>
                        <span title={pair?.baseToken.symbol} className="block truncate text-[11px] font-normal leading-5 text-muted-foreground">
                          {pair ? pair.baseToken.symbol : loading ? "Loading…" : tokens ? "No pair found" : "Unavailable"}
                        </span>
                      </span>
                  </Button>
                  <div className="flex shrink-0 items-center gap-1">
                  {onToggleFavorite && <Button variant="ghost" size="icon" aria-label={`${favorites.includes(mint) ? "Unfavorite" : "Favorite"} ${name}`} aria-pressed={favorites.includes(mint)} title={`${favorites.includes(mint) ? "Unfavorite" : "Favorite"} ${name}`}
                    onClick={() => onToggleFavorite(mint)} className={cn("h-10 w-10 md:h-8 md:w-8", favorites.includes(mint) ? "text-primary" : "text-muted-foreground hover:text-primary")}>
                    <Star className={cn("h-4 w-4", favorites.includes(mint) && "fill-current")} />
                  </Button>}
                  <Button variant="ghost" size="icon" aria-label={`Remove ${name}`} title={`Remove ${name}`} disabled={disabled}
                    onClick={() => onRemove(mint)}
                    className="h-10 w-10 shrink-0 text-muted-foreground hover:text-down md:h-8 md:w-8">
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                  </div>
                  <div className="col-span-2 mt-3 grid grid-cols-2 gap-4 border-t border-border/50 pt-2">
                    <div className="min-w-0">
                      <span className="mb-1 block text-[9px] font-medium uppercase tracking-wider text-muted-foreground">Market cap</span>
                      <span className="num block text-xs font-semibold text-foreground">{pair ? usd(pair.marketCap) : loading ? <Loader2 aria-label="Loading coin data" className="h-3.5 w-3.5 animate-spin text-primary" /> : "—"}</span>
                    </div>
                    <div className="min-w-0 text-right">
                      <span className="mb-1 block text-[9px] font-medium uppercase tracking-wider text-muted-foreground">ATH market cap</span>
                      {token ? <AthCell token={token} /> : <span className="num block text-xs text-foreground">—</span>}
                    </div>
                  </div>
                </motion.li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
