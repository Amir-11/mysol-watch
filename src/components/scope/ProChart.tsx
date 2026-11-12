import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { BarChart3, CandlestickChart, LineChart, Maximize2, Minimize2, Crosshair, Loader2 } from "lucide-react";
import { getOhlcv, type Candle, type ChartTF } from "@/lib/market.functions";
import { price as fmtPrice, usd } from "@/lib/format";
import { cn } from "@/lib/utils";

const TFS: ChartTF[] = ["1m", "5m", "15m", "1h", "4h", "1d"];
type Kind = "candles" | "line" | "area";

/** Resolve a CSS variable to an rgba() string the canvas chart understands. */
function cssColor(name: string, alpha = 1) {
  const c = document.createElement("canvas");
  c.width = c.height = 1;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name).trim() || "#888";
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return `rgba(${r},${g},${b},${alpha})`;
}

export function ProChart({ pair, supply, symbol }: { pair: string; supply: number | null; symbol: string }) {
  const [tf, setTf] = useState<ChartTF>("15m");
  const [kind, setKind] = useState<Kind>("candles");
  const [mode, setMode] = useState<"price" | "mc">("price");
  const [full, setFull] = useState(false);
  const [legend, setLegend] = useState<Candle | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const api = useRef<{ chart: any; main: any; vol: any; lib: any } | null>(null);
  const fn = useServerFn(getOhlcv);

  const q = useQuery({
    queryKey: ["ohlcv", pair, tf],
    queryFn: () => fn({ data: { pair, tf } }),
    refetchInterval: 20_000,
    placeholderData: (p) => p,
  });

  const mult = mode === "mc" && supply ? supply : 1;
  const candles = (q.data ?? []).map((c) => ({ ...c, open: c.open * mult, high: c.high * mult, low: c.low * mult, close: c.close * mult }));

  // Create chart once per series type
  useEffect(() => {
    let disposed = false;
    let ro: ResizeObserver | null = null;
    (async () => {
      const lib = await import("lightweight-charts");
      if (disposed || !box.current) return;
      const fg = cssColor("--muted-foreground");
      const grid = cssColor("--foreground", 0.04);
      const up = cssColor("--up"), down = cssColor("--down"), pri = cssColor("--primary");
      const chart = lib.createChart(box.current, {
        autoSize: true,
        layout: { background: { type: lib.ColorType.Solid, color: "rgba(0,0,0,0)" }, textColor: fg, fontFamily: "JetBrains Mono", fontSize: 11, attributionLogo: false },
        grid: { vertLines: { color: grid }, horzLines: { color: grid } },
        rightPriceScale: { borderVisible: false, scaleMargins: { top: 0.08, bottom: 0.24 } },
        timeScale: { borderVisible: false, timeVisible: true, secondsVisible: false, rightOffset: 6 },
        crosshair: {
          mode: lib.CrosshairMode.Normal,
          vertLine: { color: cssColor("--primary", 0.5), labelBackgroundColor: pri, style: lib.LineStyle.Dashed },
          horzLine: { color: cssColor("--primary", 0.5), labelBackgroundColor: pri, style: lib.LineStyle.Dashed },
        },
        localization: { priceFormatter: (p: number) => (p >= 1000 ? usd(p) : fmtPrice(p)) },
      });
      const main =
        kind === "candles"
          ? chart.addSeries(lib.CandlestickSeries, { upColor: up, downColor: down, borderUpColor: up, borderDownColor: down, wickUpColor: up, wickDownColor: down, priceFormat: { type: "price", precision: 12, minMove: 1e-12 } })
          : kind === "area"
            ? chart.addSeries(lib.AreaSeries, { lineColor: pri, topColor: cssColor("--primary", 0.35), bottomColor: cssColor("--magenta", 0.02), lineWidth: 2, priceFormat: { type: "price", precision: 12, minMove: 1e-12 } })
            : chart.addSeries(lib.LineSeries, { color: pri, lineWidth: 2, priceFormat: { type: "price", precision: 12, minMove: 1e-12 } });
      const vol = chart.addSeries(lib.HistogramSeries, { priceScaleId: "vol", priceFormat: { type: "volume" } });
      chart.priceScale("vol").applyOptions({ scaleMargins: { top: 0.8, bottom: 0 } });
      chart.subscribeCrosshairMove((p: any) => {
        const d = p?.seriesData?.get(main);
        if (!d) return setLegend(null);
        const v = p.seriesData.get(vol);
        setLegend({ time: p.time, open: d.open ?? d.value, high: d.high ?? d.value, low: d.low ?? d.value, close: d.close ?? d.value, volume: v?.value ?? 0 });
      });
      api.current = { chart, main, vol, lib };
      setLegend(null);
      // trigger data push
      push();
    })();
    return () => {
      disposed = true;
      ro?.disconnect();
      api.current?.chart.remove();
      api.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind]);

  const lastKey = useRef("");
  function push() {
    const a = api.current;
    if (!a || !candles.length) return;
    const up = cssColor("--up", 0.45), down = cssColor("--down", 0.45);
    a.main.setData(kind === "candles" ? candles : candles.map((c) => ({ time: c.time, value: c.close })));
    a.vol.setData(candles.map((c) => ({ time: c.time, value: c.volume, color: c.close >= c.open ? up : down })));
    const key = `${pair}-${tf}-${mode}-${kind}`;
    if (lastKey.current !== key) {
      a.chart.timeScale().fitContent();
      lastKey.current = key;
    }
  }
  useEffect(push); // re-push whenever data / mode changes

  const last = candles.at(-1);
  const first = candles[0];
  const shown = legend ?? last;
  const chg = first && last ? ((last.close - first.open) / first.open) * 100 : null;

  return (
    <div className={cn("glass neon-border flex flex-col overflow-hidden rounded-2xl", full ? "fixed inset-3 z-50" : "h-[520px]")}>
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2">
        <div className="flex rounded-lg bg-muted p-0.5">
          {TFS.map((t) => (
            <button key={t} onClick={() => setTf(t)}
              className={cn("num rounded-md px-2.5 py-1 text-[11px] transition", tf === t ? "bg-primary text-primary-foreground glow" : "text-muted-foreground hover:text-foreground")}>{t}</button>
          ))}
        </div>
        <div className="flex rounded-lg bg-muted p-0.5">
          {([["candles", CandlestickChart], ["line", LineChart], ["area", BarChart3]] as const).map(([k, I]) => (
            <button key={k} onClick={() => setKind(k)} aria-label={k}
              className={cn("rounded-md p-1.5 transition", kind === k ? "bg-accent text-primary" : "text-muted-foreground hover:text-foreground")}><I className="h-3.5 w-3.5" /></button>
          ))}
        </div>
        <div className="flex rounded-lg bg-muted p-0.5 text-[11px]">
          {(["price", "mc"] as const).map((m) => (
            <button key={m} onClick={() => setMode(m)} disabled={m === "mc" && !supply}
              className={cn("rounded-md px-2.5 py-1 font-medium uppercase tracking-wider transition disabled:opacity-30", mode === m ? "bg-accent text-primary" : "text-muted-foreground hover:text-foreground")}>{m === "price" ? "Price" : "MCap"}</button>
          ))}
        </div>
        <button onClick={() => api.current?.chart.timeScale().fitContent()} className="rounded-md p-1.5 text-muted-foreground hover:text-foreground" aria-label="Reset zoom"><Crosshair className="h-3.5 w-3.5" /></button>
        <div className="ml-auto flex items-center gap-2">
          {q.isFetching && <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />}
          <button onClick={() => setFull((f) => !f)} className="rounded-md p-1.5 text-muted-foreground hover:text-foreground" aria-label="Fullscreen">
            {full ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
      <div className="num flex flex-wrap items-center gap-x-4 gap-y-1 px-4 pt-2 text-[11px] text-muted-foreground">
        <span className="font-display text-xs text-foreground">{symbol}/USD · {tf}</span>
        {shown && (
          <>
            <span>O <b className="text-foreground">{fmt(shown.open, mode)}</b></span>
            <span>H <b className="text-up">{fmt(shown.high, mode)}</b></span>
            <span>L <b className="text-down">{fmt(shown.low, mode)}</b></span>
            <span>C <b className={shown.close >= shown.open ? "text-up" : "text-down"}>{fmt(shown.close, mode)}</b></span>
            <span>Vol <b className="text-foreground">{usd(shown.volume)}</b></span>
          </>
        )}
        {chg != null && !legend && <span>Range <b className={chg >= 0 ? "text-up" : "text-down"}>{chg >= 0 ? "+" : ""}{chg.toFixed(2)}%</b></span>}
      </div>
      <div className="relative min-h-0 flex-1">
        <div ref={box} className="absolute inset-0" />
        {!q.isLoading && !candles.length && (
          <div className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">No chart data for this pool yet.</div>
        )}
        {q.isLoading && <div className="scanline absolute inset-x-0 top-1/2 h-px" />}
      </div>
    </div>
  );
}

const fmt = (n: number, mode: "price" | "mc") => (mode === "mc" ? usd(n) : fmtPrice(n));
