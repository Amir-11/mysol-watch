import { useEffect, useRef, useState } from "react";
import { forceCollide, forceSimulation, forceX, forceY, type SimulationNodeDatum } from "d3-force";
import type { Token } from "@/lib/dex";
import { pct, usd } from "@/lib/format";
import { cn } from "@/lib/utils";

type TF = "m5" | "h1" | "h6" | "h24";
type Size = "change" | "mc" | "vol";
type N = SimulationNodeDatum & { id: string; r: number; t: Token };

export function Bubbles({ tokens, onSelect, selected }: { tokens: Token[]; onSelect: (m: string) => void; selected: string | null }) {
  const box = useRef<HTMLDivElement>(null);
  const [tf, setTf] = useState<TF>("h24");
  const [size, setSize] = useState<Size>("change");
  const [nodes, setNodes] = useState<N[]>([]);
  const prev = useRef<Map<string, N>>(new Map());

  useEffect(() => {
    const el = box.current;
    if (!el || !tokens.length) return setNodes([]);
    const W = el.clientWidth, H = el.clientHeight;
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
      const share = Math.sqrt(vals[i]! / max) / sumSq;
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
        for (const n of ns) {
          n.x = Math.max(n.r, Math.min(W - n.r, n.x!));
          n.y = Math.max(n.r, Math.min(H - n.r, n.y!));
        }
        setNodes([...ns]);
      });
    prev.current = new Map(ns.map((n) => [n.id, n]));
    return () => { sim.stop(); };
  }, [tokens, tf, size]);

  return (
    <div className="glass neon-border flex h-full min-h-[420px] flex-col overflow-hidden rounded-2xl">
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2">
        <span className="font-display text-xs">Bubble map</span>
        <div className="ml-auto flex rounded-lg bg-muted p-0.5 text-[11px]">
          {(["m5", "h1", "h6", "h24"] as TF[]).map((k) => (
            <button key={k} onClick={() => setTf(k)} className={cn("num rounded-md px-2 py-1", tf === k ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>{k.replace("m5", "5m").replace("h", "") + (k.startsWith("h") ? "h" : "")}</button>
          ))}
        </div>
        <div className="flex rounded-lg bg-muted p-0.5 text-[11px]">
          {([["change", "% Change"], ["mc", "MCap"], ["vol", "Volume"]] as const).map(([k, l]) => (
            <button key={k} onClick={() => setSize(k)} className={cn("rounded-md px-2 py-1", size === k ? "bg-accent text-primary" : "text-muted-foreground hover:text-foreground")}>{l}</button>
          ))}
        </div>
      </div>
      <div ref={box} className="relative min-h-0 flex-1">
        {nodes.map((n) => {
          const c = n.t.best.priceChange[tf] ?? 0;
          const upish = c >= 0;
          const intensity = Math.min(1, Math.abs(c) / 20) * 55 + 15;
          const color = upish ? "var(--up)" : "var(--down)";
          return (
            <button key={n.id} onClick={() => onSelect(n.id)}
              className={cn("absolute flex flex-col items-center justify-center rounded-full text-center transition-[box-shadow,transform] duration-200 hover:z-10 hover:scale-110", selected === n.id && "z-10")}
              style={{
                left: n.x! - n.r, top: n.y! - n.r, width: n.r * 2, height: n.r * 2,
                background: `radial-gradient(circle at 50% 35%, color-mix(in oklab, ${color} ${intensity * 0.5}%, transparent), color-mix(in oklab, ${color} ${intensity}%, transparent) 70%, ${color} 100%)`,
                boxShadow: `inset 0 0 ${n.r / 2}px color-mix(in oklab, ${color} 60%, transparent), 0 0 ${selected === n.id ? 30 : 12}px color-mix(in oklab, ${color} ${selected === n.id ? 80 : 35}%, transparent)`,
              }}>
              {n.t.best.info?.imageUrl && n.r > 34 && (
                <img src={n.t.best.info.imageUrl} alt="" className="rounded-full ring-1 ring-foreground/20" style={{ width: n.r * 0.55, height: n.r * 0.55 }} />
              )}
              <span className="font-display font-bold leading-tight" style={{ fontSize: Math.max(9, n.r / 4.2) }}>{n.t.best.baseToken.symbol}</span>
              <span className="num leading-tight" style={{ fontSize: Math.max(8, n.r / 5.5) }}>{size === "change" ? pct(c) : usd(size === "mc" ? n.t.best.marketCap : n.t.best.volume.h24)}</span>
            </button>
          );
        })}
        {!tokens.length && <p className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">Add coins to see bubbles.</p>}
      </div>
    </div>
  );
}
