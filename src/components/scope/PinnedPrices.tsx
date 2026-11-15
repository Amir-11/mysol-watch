import { useQuery } from "@tanstack/react-query";
import { fetchTokens } from "@/lib/dex";
import { price, pct } from "@/lib/format";
import { cn } from "@/lib/utils";
import btcLogo from "@/assets/btc-logo.png";
import spcxLogo from "@/assets/spcx-logo.png";

const PINS = [
  { label: "SOL", mint: "So11111111111111111111111111111111111111112", logo: null as string | null },
  { label: "BTC", mint: "cbbtcf3aa214zXHbiAZQwf4122FBYbraNdFqgw4iMij", logo: btcLogo },
  { label: "SPCX", mint: "SPCXxcqXj6e5dJDVNovHN8744zkbhM2bYudU45BimGb", logo: spcxLogo },
];

export function PinnedPrices() {
  const q = useQuery({ queryKey: ["pinned-prices"], queryFn: () => fetchTokens(PINS.map((p) => p.mint)), refetchInterval: 15_000 });
  return (
    <div className="flex items-center gap-1.5" aria-label="Pinned prices">
      {PINS.map((p) => {
        const pair = q.data?.[p.mint]?.best;
        const c = pair?.priceChange.h24 ?? 0;
        const img = pair?.info?.imageUrl ?? p.logo;
        return (
          <div key={p.label} className="premium-chip num flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[11px]">
            {img && <img src={img} alt="" width={20} height={20} loading="lazy" className="h-5 w-5 rounded-full ring-1 ring-primary/40 shadow-[0_0_10px_color-mix(in_oklab,var(--primary)_45%,transparent)]" />}
            <b className="font-display text-foreground">{p.label}</b>
            <span key={pair?.priceUsd} className="flash rounded px-0.5 text-foreground">{pair ? price(pair.priceUsd) : "—"}</span>
            {pair && <span className={cn(c >= 0 ? "text-up" : "text-down")}>{pct(c)}</span>}
          </div>
        );
      })}
    </div>
  );
}
