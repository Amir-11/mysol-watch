import { useState } from "react";
import { cn } from "@/lib/utils";

export function TokenAvatar({ src, symbol, className }: { src?: string | undefined; symbol: string; className?: string }) {
  const [err, setErr] = useState(false);
  return (
    <div className={cn("relative shrink-0 overflow-hidden rounded-md bg-secondary ring-1 ring-border", className)}>
      {src && !err ? (
        <img src={src} alt={symbol} loading="lazy" onError={() => setErr(true)} className="h-full w-full object-cover" />
      ) : (
        <span className="grid h-full w-full place-items-center text-xs font-semibold text-muted-foreground">
          {symbol.slice(0, 2).toUpperCase()}
        </span>
      )}
    </div>
  );
}
