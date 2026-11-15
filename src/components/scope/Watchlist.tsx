import { useState, type FormEvent } from "react";
import { motion } from "motion/react";
import { Loader2, Plus, ScanSearch, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isMint, type Token } from "@/lib/dex";
import { price, short, usd } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Change } from "./Change";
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
};

export function Watchlist({ list, tokens, loading, selected, onSelect, onAdd, onRemove, disabled = false }: WatchlistProps) {
  const [address, setAddress] = useState("");
  const [error, setError] = useState<string | null>(null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const mint = address.trim();
    if (!isMint(mint)) {
      setError("Enter a valid Solana contract address.");
      return;
    }
    if (list.includes(mint)) {
      setError("This coin is already in your watchlist.");
      return;
    }
    onAdd(mint);
    setAddress("");
    setError(null);
  }

  return (
    <section aria-label="Coin watchlist" className="relative flex h-full min-h-0 flex-col overflow-hidden border-r border-border bg-sidebar/70 backdrop-blur-xl">
      <div aria-hidden className="pointer-events-none absolute -top-24 left-1/2 h-48 w-72 -translate-x-1/2 rounded-full bg-primary/15 blur-3xl" />
      <div className="relative space-y-4 border-b border-border p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-widest">
            <span className="pulse-ring h-2 w-2 rounded-full bg-primary" />Watchlist
          </h2>
          <span className="num rounded-full bg-primary/15 px-2 py-0.5 text-[11px] text-primary">{list.length}</span>
        </div>
        <form onSubmit={submit} className="space-y-2">
          <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground"><ScanSearch className="h-3.5 w-3.5 text-primary" />Paste a contract address to start tracking.</p>
          <div className="flex gap-2">
            <Input
              aria-label="Solana contract address"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "watchlist-address-error" : undefined}
              placeholder="Solana contract address"
              autoComplete="off"
              spellCheck={false}
              value={address}
              onChange={(event) => { setAddress(event.target.value); setError(null); }}
              className="num min-w-0 text-xs transition-shadow focus-visible:shadow-[0_0_0_3px_color-mix(in_oklab,var(--primary)_25%,transparent)] md:text-xs"
            />
            <Button type="submit" size="icon" aria-label="Add coin" title="Add coin" disabled={disabled || !address.trim()} className="glow shrink-0">
              <Plus />
            </Button>
          </div>
          {error && <p id="watchlist-address-error" role="alert" className="text-xs text-down">{error}</p>}
        </form>
      </div>
      <div className="relative min-h-0 flex-1 overflow-y-auto p-3">
        {list.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Your watchlist is empty.</p>
        ) : (
          <ul className="space-y-2">
            {list.map((mint, index) => {
              const token = tokens?.[mint];
              const pair = token?.best;
              const name = pair?.baseToken.symbol ?? short(mint);
              const active = selected === mint;
              return (
                <motion.li
                  key={mint}
                  layout
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.04, type: "spring", stiffness: 260, damping: 24 }}
                  className={cn("group premium-card relative flex items-start overflow-hidden rounded-xl transition-transform duration-300 hover:-translate-y-0.5", active && "premium-active")}
                >
                  {active && (
                    <motion.span
                      layoutId="watchlist-active-bar"
                      aria-hidden
                      className="absolute inset-y-2 left-0 w-1 rounded-full bg-gradient-brand shadow-[0_0_12px_var(--primary)]"
                    />
                  )}
                  <Button
                    variant="ghost"
                    aria-label={`Select ${name}`}
                    aria-pressed={active}
                    onClick={() => onSelect(mint)}
                    className="h-auto min-w-0 flex-1 flex-col items-stretch gap-2.5 whitespace-normal p-3 pl-4 text-left hover:bg-transparent"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span className={cn("relative shrink-0 rounded-full transition-shadow duration-300", active && "shadow-[0_0_16px_color-mix(in_oklab,var(--primary)_55%,transparent)]")}>
                        <TokenAvatar src={pair?.info?.imageUrl} symbol={pair?.baseToken.symbol ?? "?"} className="h-10 w-10 ring-1 ring-primary/30" />
                        {pair && (
                          <span
                            aria-hidden
                            className={cn(
                              "absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-sidebar",
                              (pair.priceChange.h24 ?? 0) >= 0 ? "bg-up shadow-[0_0_6px_var(--up)]" : "bg-down shadow-[0_0_6px_var(--down)]",
                            )}
                          />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-display text-sm font-semibold">{name}</span>
                        <span className="block truncate text-[11px] text-muted-foreground">{pair?.baseToken.name ?? short(mint)}</span>
                      </span>
                      {pair && <span className="num shrink-0 text-sm font-semibold text-foreground">{price(pair.priceUsd)}</span>}
                      {loading && !pair && <Loader2 aria-label="Loading coin data" className="animate-spin text-primary" />}
                    </span>
                    {pair ? (
                      <span className="grid min-w-0 grid-cols-4 gap-1.5 text-[11px]">
                        <span className="min-w-0 rounded-md bg-background/40 px-1.5 py-1">
                          <span className="block text-[9px] uppercase tracking-wider text-muted-foreground">MC</span>
                          <span className="num block truncate">{usd(pair.marketCap)}</span>
                        </span>
                        <span className="min-w-0 rounded-md bg-background/40 px-1.5 py-1">
                          <span className="block text-[9px] uppercase tracking-wider text-muted-foreground">5m</span>
                          <Change v={pair.priceChange.m5} className="block truncate" />
                        </span>
                        <span className="min-w-0 rounded-md bg-background/40 px-1.5 py-1">
                          <span className="block text-[9px] uppercase tracking-wider text-muted-foreground">1h</span>
                          <Change v={pair.priceChange.h1} className="block truncate" />
                        </span>
                        <span className="min-w-0 rounded-md bg-background/40 px-1.5 py-1">
                          <span className="block text-[9px] uppercase tracking-wider text-muted-foreground">24h</span>
                          <Change v={pair.priceChange.h24} className="block truncate" />
                        </span>
                      </span>
                    ) : (
                      <span className="text-[11px] text-muted-foreground">{loading ? "Loading market data…" : tokens ? "No trading pair found" : "Market data unavailable"}</span>
                    )}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove ${name}`}
                    title={`Remove ${name}`}
                    disabled={disabled}
                    onClick={() => onRemove(mint)}
                    className="mr-1 mt-2 h-7 w-7 shrink-0 text-muted-foreground transition-opacity hover:text-down max-md:opacity-100 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
                  >
                    <Trash2 />
                  </Button>
                </motion.li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
