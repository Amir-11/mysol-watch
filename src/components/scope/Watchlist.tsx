import { useState, type FormEvent } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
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
    <section aria-label="Coin watchlist" className="flex h-full min-h-0 flex-col border-r border-border bg-sidebar/70 backdrop-blur-xl">
      <div className="space-y-4 border-b border-border p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-widest"><span className="pulse-ring h-2 w-2 rounded-full bg-primary" />Watchlist</h2>
          <span className="num rounded-full bg-primary/15 px-2 py-0.5 text-[11px] text-primary">{list.length}</span>
        </div>
        <form onSubmit={submit} className="space-y-2">
          <p className="text-[11px] text-muted-foreground">Paste a contract address to start tracking.</p>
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
              className="num min-w-0 text-xs md:text-xs"
            />
            <Button type="submit" size="icon" aria-label="Add coin" title="Add coin" disabled={disabled || !address.trim()} className="shrink-0">
              <Plus />
            </Button>
          </div>
          {error && <p id="watchlist-address-error" role="alert" className="text-xs text-down">{error}</p>}
        </form>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {list.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Your watchlist is empty.</p>
        ) : (
          <ul className="space-y-2">
            {list.map((mint, index) => {
              const token = tokens?.[mint];
              const pair = token?.best;
              const name = pair?.baseToken.symbol ?? short(mint);
              return (
                <li key={mint} style={{ animationDelay: `${index * 40}ms` }} className={cn("rise-in premium-card flex items-start rounded-xl", selected === mint && "premium-active")}>
                  <Button
                    variant="ghost"
                    aria-label={`Select ${name}`}
                    aria-pressed={selected === mint}
                    onClick={() => onSelect(mint)}
                    className="h-auto min-w-0 flex-1 flex-col items-stretch gap-3 whitespace-normal p-3 text-left hover:bg-transparent"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <TokenAvatar src={pair?.info?.imageUrl} symbol={pair?.baseToken.symbol ?? "?"} className="h-10 w-10 ring-1 ring-primary/30" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-display text-sm font-semibold">{name}</span>
                        <span className="block truncate text-[11px] text-muted-foreground">{pair?.baseToken.name ?? short(mint)}</span>
                      </span>
                      {loading && !pair && <Loader2 aria-label="Loading coin data" className="animate-spin text-primary" />}
                    </span>
                    {pair ? (
                      <span className="grid min-w-0 grid-cols-3 gap-2 rounded-lg bg-background/40 p-2 text-[11px]">
                        <span className="min-w-0"><span className="block text-muted-foreground">Price</span><span className="num block break-all">{price(pair.priceUsd)}</span></span>
                        <span className="min-w-0"><span className="block text-muted-foreground">MC</span><span className="num block break-all">{usd(pair.marketCap)}</span></span>
                        <span className="min-w-0"><span className="block text-muted-foreground">24h</span><Change v={pair.priceChange.h24} className="block break-all" /></span>
                      </span>
                    ) : (
                      <span className="text-[11px] text-muted-foreground">{loading ? "Loading market data…" : tokens ? "No trading pair found" : "Market data unavailable"}</span>
                    )}
                  </Button>
                  <Button variant="ghost" size="icon" aria-label={`Remove ${name}`} title={`Remove ${name}`} disabled={disabled} onClick={() => onRemove(mint)} className="mr-1 mt-2 h-7 w-7 shrink-0 text-muted-foreground hover:text-down">
                    <Trash2 />
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}