import { useEffect, useRef, useState, type CSSProperties } from "react";
import { forceCollide, forceSimulation, forceX, forceY, type SimulationNodeDatum } from "d3-force";
import { Portal } from "@radix-ui/react-hover-card";
import { Button } from "@/components/ui/button";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { BubblePreview } from "./BubblePreview";
import type { Token } from "@/lib/dex";
import { pct, usd } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Star } from "lucide-react";

type TF = "m5" | "h1" | "h6" | "h24";
type Size = "change" | "mc" | "vol";
type N = SimulationNodeDatum & { id: string; r: number; t: Token };

export function Bubbles({ tokens, onSelect, selected, favoritesOnly = false, favoriteCount = 0, onFavoritesFilterChange, favorites = [], onToggleFavorite }: { tokens: Token[]; onSelect: (m: string) => void; selected: string | null; favoritesOnly?: boolean; favoriteCount?: number; onFavoritesFilterChange?: (value: boolean) => void; favorites?: string[]; onToggleFavorite?: (mint: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [tf, setTf] = useState<TF>("h24");
  const [size, setSize] = useState<Size>("change");
  const [nodes, setNodes] = useState<N[]>([]);
  const prev = useRef<Map<string, N>>(new Map());
  const [hovered, setHovered] = useState<string | null>(null);
  const paused = useRef(false);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setDimensions({ width: el.clientWidth, height: el.clientHeight }));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => { paused.current = hovered !== null; }, [hovered]);

  useEffect(() => {
    const el = box.current;
    if (!el || !tokens.length) return setNodes([]);
    const W = dimensions.width, H = dimensions.height;
    if (!W || !H) return;
    const val = (t: Token) => {
      const p = t.best;
      if (size === "mc") return p.marketCap ?? p.fdv ?? 0;
      if (size === "vol") return p.volume.h24;
      return Math.abs(p.priceChange[tf] ?? 0);
    };
    const vals = tokens.map(val);
    const max = Math.max(...vals, 1e-9);
    const area = W * H * 0.42;
    const sumSq = vals.reduce((a, v) => a + Math.sqrt(v / max), 0) || 1;
    const ns: N[] = tokens.map((t, i) => {
      const share = Math.sqrt((vals[i] ?? 0) / max) / sumSq;
      const r = Math.max(28, Math.min(Math.min(W, H) / 3.2, Math.sqrt((area * share) / Math.PI)));
      const old = prev.current.get(t.mint);
      return { id: t.mint, r, t, x: old?.x ?? W / 2 + (Math.random() - 0.5) * W * 0.6, y: old?.y ?? H / 2 + (Math.random() - 0.5) * H * 0.6 };
    });
    const sim = forceSimulation(ns)
      .force("x", forceX(W / 2).strength(0.04))
      .force("y", forceY(H / 2).strength(0.06))
      .force("c", forceCollide<N>((d) => d.r + 3).strength(0.9))
      .alphaDecay(0.03)
      .on("tick", () => {
        if (paused.current) return;
        for (const n of ns) {
          n.x = Math.max(n.r, Math.min(W - n.r, n.x ?? W / 2));
          n.y = Math.max(n.r, Math.min(H - n.r, n.y ?? H / 2));
        }
        setNodes([...ns]);
      });
    prev.current = new Map(ns.map((n) => [n.id, n]));
    return () => { sim.stop(); };
  }, [tokens, tf, size, dimensions]);

  return (
    <div className="glass neon-border flex h-full min-h-[420px] flex-col overflow-hidden rounded-2xl">
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2">
        <span className="font-display text-xs">Bubble map</span>
        {onFavoritesFilterChange && <div role="group" aria-label="Bubble watchlist" className="flex items-center rounded-md bg-muted p-0.5">
          <Button variant="ghost" size="sm" aria-pressed={!favoritesOnly} onClick={() => onFavoritesFilterChange(false)} className={cn("h-8 px-2 text-xs", !favoritesOnly && "bg-primary/15 text-primary")}>All coins</Button>
          <Button variant="ghost" size="sm" aria-pressed={favoritesOnly} onClick={() => onFavoritesFilterChange(true)} className={cn("h-8 gap-1 px-2 text-xs", favoritesOnly && "bg-primary/15 text-primary")}><Star className={cn("h-3.5 w-3.5", favoritesOnly && "fill-current")} />Favorites <span className="num">{favoriteCount}</span></Button>
        </div>}
        <div className="ml-auto flex rounded-lg bg-muted p-0.5 text-[11px]">
          {(["m5", "h1", "h6", "h24"] as TF[]).map((k) => (
             <Button variant="ghost" key={k} onClick={() => setTf(k)} className={cn("num h-auto rounded-md px-2 py-1 text-[11px]", tf === k ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>{k.replace("m5", "5m").replace("h", "") + (k.startsWith("h") ? "h" : "")}</Button>
          ))}
        </div>
        <div className="flex rounded-lg bg-muted p-0.5 text-[11px]">
          {([["change", "% Change"], ["mc", "MCap"], ["vol", "Volume"]] as const).map(([k, l]) => (
            <Button variant="ghost" key={k} onClick={() => setSize(k)} className={cn("h-auto rounded-md px-2 py-1 text-[11px]", size === k ? "bg-accent text-primary" : "text-muted-foreground hover:text-foreground")}>{l}</Button>
          ))}
        </div>
      </div>
      <div ref={box} className="relative min-h-0 flex-1">
        {nodes.map((n) => {
          const c = n.t.best.priceChange[tf] ?? 0;
          const upish = c >= 0;
          const intensity = Math.min(1, Math.abs(c) / 20) * 55 + 15;
          return (
            <HoverCard key={n.id} open={hovered === n.id} onOpenChange={(open) => setHovered((current) => open ? n.id : current === n.id ? null : current)} openDelay={180} closeDelay={250}>
            <HoverCardTrigger asChild>
            <Button variant="ghost" aria-label={`${n.t.best.baseToken.symbol} bubble`} onClick={() => { if (window.matchMedia("(hover: none)").matches) setHovered(n.id); else onSelect(n.id); }} onFocus={() => setHovered(n.id)} onKeyDown={(event) => { if (event.key === "Escape") setHovered(null); }}
              className={cn("coin-bubble absolute flex flex-col items-center justify-center gap-0 overflow-hidden whitespace-normal rounded-full p-0 text-center transition-[box-shadow,transform] duration-200 hover:z-10 hover:scale-105 motion-reduce:transition-none motion-reduce:hover:scale-100", upish ? "coin-bubble-up" : "coin-bubble-down", selected === n.id && "coin-bubble-selected z-10")}
              style={{
                left: (n.x ?? 0) - n.r, top: (n.y ?? 0) - n.r, width: n.r * 2, height: n.r * 2,
                "--bubble-radius": `${n.r}px`, "--bubble-strength": `${intensity}%`, "--bubble-inner-strength": `${intensity * 0.5}%`,
              } as CSSProperties}>
              {n.t.best.info?.imageUrl && n.r > 34 && (
                <img src={n.t.best.info.imageUrl} alt="" className="rounded-full ring-1 ring-foreground/20" style={{ width: n.r * 0.55, height: n.r * 0.55 }} />
              )}
              <span className="max-w-[85%] truncate font-display font-bold leading-tight" style={{ fontSize: Math.max(9, Math.min(32, n.r / 4.2)) }}>{n.t.best.baseToken.symbol}</span>
              <span className="num max-w-[85%] truncate leading-tight" style={{ fontSize: Math.max(8, Math.min(24, n.r / 5.5)) }}>{size === "change" ? pct(c) : usd(size === "mc" ? n.t.best.marketCap : n.t.best.volume.h24)}</span>
            </Button>
            </HoverCardTrigger>
            <Portal>
              <HoverCardContent role="dialog" aria-label={`${n.t.best.baseToken.symbol} preview`} side={dimensions.width < 400 ? "top" : "right"} align="center" sideOffset={12} collisionPadding={12} sticky="always" onKeyDown={(event) => { if (event.key === "Escape") { event.stopPropagation(); setHovered(null); } }} className="max-h-[min(calc(100dvh-24px),var(--radix-hover-card-content-available-height))] w-[340px] max-w-[calc(100vw-24px)] overflow-y-auto border-primary/30 bg-popover p-4 shadow-lg motion-reduce:animate-none">
                <BubblePreview token={tokens.find((t) => t.mint === n.id) ?? n.t} onSelect={onSelect} onClose={() => setHovered(null)} favorite={favorites.includes(n.id)} {...(onToggleFavorite ? { onToggleFavorite } : {})} />
              </HoverCardContent>
            </Portal>
            </HoverCard>
          );
        })}
        {!tokens.length && <p className="absolute inset-0 grid place-items-center px-4 text-center text-sm text-muted-foreground">{favoritesOnly ? "No favorite coins yet." : "Add coins to see bubbles."}</p>}
      </div>
    </div>
  );
}
