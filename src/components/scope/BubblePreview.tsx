import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUpRight, Check, ExternalLink, Loader2, NotebookPen, Pencil, Star, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Token } from "@/lib/dex";
import { getSecurity } from "@/lib/market.functions";
import { coinXLinks, largestHolder, onePercentSupplyValue } from "@/lib/bubble-info";
import { pct, short, usd } from "@/lib/format";
import { useThesis } from "@/lib/thesis";
import { TokenAvatar } from "./TokenAvatar";
import { Change } from "./Change";
import { cn } from "@/lib/utils";

export function BubblePreview({ token, onSelect, onClose, favorite = false, onToggleFavorite }: { token: Token; onSelect: (mint: string) => void; onClose: () => void; favorite?: boolean; onToggleFavorite?: (mint: string) => void }) {
  const securityFn = useServerFn(getSecurity);
  const security = useQuery({
    queryKey: ["sec", token.mint],
    queryFn: () => securityFn({ data: { mint: token.mint } }),
    staleTime: 60_000,
    retry: 1,
  });
  const { thesis, save, saving, ready } = useThesis(token.mint);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const holder = largestHolder(security.data);
  const value = onePercentSupplyValue(token, security.data);
  const links = coinXLinks(token);
  const p = token.best;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
        <div className="flex min-w-0 items-center gap-3">
        <TokenAvatar src={p.info?.imageUrl} symbol={p.baseToken.symbol} className="h-10 w-10 shrink-0" />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-display text-base font-bold">{p.baseToken.symbol}</h3>
          <p className="truncate text-xs text-muted-foreground">{p.baseToken.name}</p>
        </div>
        <Change v={p.priceChange.h24} className="shrink-0 text-xs" />
        </div>
        <div className="flex shrink-0 items-center gap-1">
        {onToggleFavorite && <Button variant="ghost" size="icon" aria-label={`${favorite ? "Unfavorite" : "Favorite"} ${p.baseToken.symbol}`} title={favorite ? "Remove from favorites" : "Add to favorites"} aria-pressed={favorite} onClick={() => onToggleFavorite(token.mint)} className={cn("h-8 w-8", favorite ? "text-primary" : "text-muted-foreground hover:text-primary")}><Star className={cn("h-4 w-4", favorite && "fill-current")} /></Button>}
        <Button variant="ghost" size="icon" aria-label="Close coin preview" title="Close preview" onClick={onClose} className="h-7 w-7 shrink-0 text-muted-foreground"><X /></Button>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-x-5 gap-y-3 border-y border-border py-3">
        <div className="min-w-0"><dt className="text-[11px] text-muted-foreground">Market cap</dt><dd className="num mt-1 break-all text-sm font-semibold">{usd(p.marketCap)}</dd></div>
        <div className="min-w-0"><dt className="text-[11px] text-muted-foreground">1% supply · spot value</dt><dd className="num mt-1 break-all text-sm font-semibold text-primary">{usd(value, false)}</dd></div>
      </dl>

      <div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">Top holder</span>
          {security.isPending ? <Loader2 aria-label="Loading top holder" className="h-3.5 w-3.5 animate-spin text-primary motion-reduce:animate-none" /> : holder ? <span className="num text-sm font-semibold">{pct(holder.pct).replace(/^\+/, "")}</span> : <span className="text-xs text-muted-foreground">Unavailable</span>}
        </div>
        {holder && (
          <Button asChild variant="link" size="sm" className="mt-1 h-auto max-w-full justify-start p-0 text-xs">
            <a href={`https://solscan.io/account/${holder.owner || holder.address}`} target="_blank" rel="noreferrer"><span className="num truncate">{short(holder.owner || holder.address)}</span><ExternalLink className="h-3 w-3" /></a>
          </Button>
        )}
      </div>

      <section aria-label="Coin thesis" className="border-t border-border pt-3">
        <div className="mb-2 flex items-center gap-2">
          <NotebookPen className="h-3.5 w-3.5 text-primary" /><h4 className="text-xs font-semibold">My thesis</h4>
          <Button variant="ghost" size="icon" aria-label="Edit thesis" title="Edit thesis" onClick={() => { setDraft(thesis.text); setEditing(true); }} className="ml-auto h-6 w-6 text-muted-foreground"><Pencil /></Button>
        </div>
        {editing ? (
          <form onSubmit={async (event) => { event.preventDefault(); if (await save({ ...thesis, text: draft })) setEditing(false); }} className="space-y-2">
            <textarea aria-label="Thesis notes" value={draft} onChange={(event) => setDraft(event.target.value)} rows={3} className="w-full resize-y rounded-md border border-input bg-background p-2 text-xs outline-none focus-visible:ring-1 focus-visible:ring-ring" />
            <div className="flex justify-end gap-2"><Button type="button" variant="ghost" size="sm" onClick={() => setEditing(false)}>Cancel</Button><Button type="submit" size="sm" disabled={saving || !ready}>{saving ? <Loader2 className="animate-spin" /> : <Check />}Save</Button></div>
          </form>
        ) : <p className="max-h-28 overflow-y-auto whitespace-pre-wrap break-words text-xs leading-relaxed text-muted-foreground">{thesis.text || "No thesis saved."}</p>}
      </section>

      <div className="flex flex-wrap gap-2 border-t border-border pt-3">
        {links.official && <Button asChild variant="outline" size="sm"><a href={links.official} target="_blank" rel="noreferrer">X profile<ArrowUpRight /></a></Button>}
        <Button asChild variant="outline" size="sm"><a href={links.search} target="_blank" rel="noreferrer">CA on X<ArrowUpRight /></a></Button>
        <Button size="sm" className="ml-auto" onClick={() => onSelect(token.mint)}>Open coin<ArrowUpRight /></Button>
      </div>
      <p className="text-[10px] leading-relaxed text-muted-foreground">{security.data?.supply != null && security.data.decimals != null ? "Reported supply" : "Market-cap estimate"} · excludes fees and price impact. Holder data: RugCheck.</p>
    </div>
  );
}