import { useQuery } from "@tanstack/react-query";
import { fetchTokens } from "@/lib/dex";
import { price, pct } from "@/lib/format";
import { cn } from "@/lib/utils";

const PINS = [
  { label: "SOL", mint: "So11111111111111111111111111111111111111112" },
  { label: "BTC", mint: "cbbtcf3aa214zXHbiAZQwf4122FBYbraNdFqgw4iMij" },
  { label: "SPCX", mint: "SPCXxcqXj6e5dJDVNovHN8744zkbhM2bYudU45BimGb" },
];

export function PinnedPrices() {
  const q = useQuery({ queryKey: ["pinned-prices"], queryFn: () => fetchTokens(PINS.map((p) => p.mint)), refetchInterval: 15_000 });
  return (
    <div className="flex items-center gap-1.5" aria-label="Pinned prices">
      {PINS.map((p) => {
        const pair = q.data?.[p.mint]?.best;
        const c = pair?.priceChange.h24 ?? 0;
        return (
          <div key={p.label} className="premium-chip num flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px]">
            {pair?.info?.imageUrl && <img src={pair.info.imageUrl} alt="" className="h-3.5 w-3.5 rounded-full" />}
            <b className="font-display text-foreground">{p.label}</b>
            <span key={pair?.priceUsd} className="flash rounded px-0.5 text-foreground">{pair ? price(pair.priceUsd) : "—"}</span>
            {pair && <span className={cn(c >= 0 ? "text-up" : "text-down")}>{pct(c)}</span>}
          </div>
        );
      })}
    </div>
  );
}
