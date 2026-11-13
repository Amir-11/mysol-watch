import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { AreaChart, CandlestickChart, LineChart, Maximize2, Minimize2, ScanSearch, Loader2 } from "lucide-react";
import { motion } from "motion/react";
import { getOhlcv, type Candle, type ChartTF } from "@/lib/market.functions";
import { price as fmtPrice, usd } from "@/lib/format";
import { cn } from "@/lib/utils";

const TFS: ChartTF[] = ["1m", "5m", "15m", "1h", "4h", "1d"];
type Kind = "candles" | "line" | "area";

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
  const [kind, setKind] = useState<Kind>("area");
  const [mode, setMode] = useState<"price" | "mc">(supply ? "mc" : "price");
  const [full, setFull] = useState(false);
  const [legend, setLegend] = useState<Candle | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const api = useRef<{ chart: any; main: any; vol: any } | null>(null);
  const fn = useServerFn(getOhlcv);

  const q = useQuery({
    queryKey: ["ohlcv", pair, tf],
    queryFn: () => fn({ data: { pair, tf } }),
    refetchInterval: 20_000,
    placeholderData: (p) => p,
  });

  const mult = mode === "mc" && supply ? supply : 1;
  const candles = (q.data ?? []).map((c) => ({ ...c, open: c.open * mult, high: c.high * mult, low: c.low * mult, close: c.close * mult }));
  const data = useRef(candles);
  data.current = candles;
  const fmt = (n: number) => (mode === "mc" ? usd(n) : fmtPrice(n));
  const fmtRef = useRef(fmt);
  fmtRef.current = fmt;

  const lastKey = useRef("");
  const push = () => {
    const a = api.current;
    const cs = data.current;
    if (!a || !cs.length) return;
    const up = cssColor("--up", 0.35), down = cssColor("--down", 0.35);
    a.main.setData(kind === "candles" ? cs : cs.map((c) => ({ time: c.time, value: c.close })));
    a.vol.setData(cs.map((c) => ({ time: c.time, value: c.volume, color: c.close >= c.open ? up : down })));
    const key = `${pair}-${tf}-${mode}-${kind}`;
    if (lastKey.current !== key) {
      a.chart.timeScale().fitContent();
      lastKey.current = key;
    }
  };

  useEffect(() => {
    let disposed = false;
    (async () => {
      const lib = await import("lightweight-charts");
      if (disposed || !box.current) return;
      const fg = cssColor("--muted-foreground");
      const grid = cssColor("--primary", 0.05);
      const up = cssColor("--up"), down = cssColor("--down"), pri = cssColor("--primary");
      const priceFormat = { type: "custom" as const, minMove: 1e-12, formatter: (p: number) => fmtRef.current(p) };
      const chart = lib.createChart(box.current, {
        autoSize: true,
        layout: { background: { type: lib.ColorType.Solid, color: "rgba(0,0,0,0)" }, textColor: fg, fontFamily: "JetBrains Mono", fontSize: 11, attributionLogo: false },
        grid: { vertLines: { color: grid }, horzLines: { color: grid } },
        rightPriceScale: { borderVisible: false, scaleMargins: { top: 0.1, bottom: 0.22 } },
        timeScale: { borderVisible: false, timeVisible: true, secondsVisible: false, rightOffset: 8, barSpacing: 9 },
        crosshair: {
          mode: lib.CrosshairMode.Magnet,
          vertLine: { color: cssColor("--primary", 0.45), labelBackgroundColor: pri, style: lib.LineStyle.SparseDotted, width: 1 },
          horzLine: { color: cssColor("--primary", 0.45), labelBackgroundColor: pri, style: lib.LineStyle.SparseDotted, width: 1 },
        },
      });
      const main =
        kind === "candles"
          ? chart.addSeries(lib.CandlestickSeries, { upColor: up, downColor: down, borderUpColor: up, borderDownColor: down, wickUpColor: up, wickDownColor: down, priceFormat })
          : kind === "area"
            ? chart.addSeries(lib.AreaSeries, { lineColor: pri, topColor: cssColor("--primary", 0.4), bottomColor: cssColor("--primary", 0), lineWidth: 2, priceFormat, crosshairMarkerRadius: 5, crosshairMarkerBorderColor: pri, crosshairMarkerBackgroundColor: cssColor("--background") })
            : chart.addSeries(lib.LineSeries, { color: cssColor("--magenta"), lineWidth: 2, priceFormat, lineType: lib.LineType.Curved });
      const vol = chart.addSeries(lib.HistogramSeries, { priceScaleId: "vol", priceFormat: { type: "volume" } });
      chart.priceScale("vol").applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
      chart.subscribeCrosshairMove((p: any) => {
        const d = p?.seriesData?.get(main);
        if (!d) return setLegend(null);
        const v = p.seriesData.get(vol);
        setLegend({ time: p.time, open: d.open ?? d.value, high: d.high ?? d.value, low: d.low ?? d.value, close: d.close ?? d.value, volume: v?.value ?? 0 });
      });
      api.current = { chart, main, vol };
      lastKey.current = "";
      push();
    })();
    return () => {
      disposed = true;
      api.current?.chart.remove();
      api.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind]);

  useEffect(push);

  const last = candles.at(-1);
  const first = candles[0];
  const shown = legend ?? last;
  const chg = first && last ? ((last.close - first.open) / first.open) * 100 : null;
  const hi = candles.length ? Math.max(...candles.map((c) => c.high)) : null;
  const lo = candles.length ? Math.min(...candles.map((c) => c.low)) : null;

  const Seg = ({ on, children, onClick, label }: { on: boolean; children: React.ReactNode; onClick: () => void; label?: string }) => (
    <button onClick={onClick} aria-label={label} className={cn("relative rounded-full px-3 py-1.5 text-[11px] transition-colors", on ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
      {on && <motion.span layoutId={`seg-${label ? "k" : "t"}-${pair}`} className="absolute inset-0 rounded-full bg-primary glow" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
      <span className="relative flex items-center gap-1">{children}</span>
    </button>
  );

  return (
    <div className={cn("glass neon-border flex flex-col overflow-hidden rounded-3xl", full ? "fixed inset-4 z-50 bg-background" : "h-[540px]")}>
      <div className="flex flex-wrap items-center gap-3 px-5 pt-4">
        <div className="mr-auto">
          <div className="font-display text-sm text-muted-foreground">{symbol} · {mode === "mc" ? "Market cap" : "Price"} · {tf}</div>
          <div className="num flex items-baseline gap-3">
            <span className="text-2xl font-semibold text-glow">{shown ? fmt(shown.close) : "—"}</span>
            {chg != null && !legend && <span className={cn("text-sm", chg >= 0 ? "text-up" : "text-down")}>{chg >= 0 ? "+" : ""}{chg.toFixed(2)}% range</span>}
          </div>
        </div>
        <div className="flex rounded-full bg-muted p-1">
          {TFS.map((t) => <Seg key={t} on={tf === t} onClick={() => setTf(t)}><span className="num">{t}</span></Seg>)}
        </div>
        <div className="flex rounded-full bg-muted p-1">
          {([["area", AreaChart], ["candles", CandlestickChart], ["line", LineChart]] as const).map(([k, I]) => (
            <Seg key={k} on={kind === k} onClick={() => setKind(k)} label={k}><I className="h-3.5 w-3.5" /></Seg>
          ))}
        </div>
        <div className="flex rounded-full bg-muted p-1">
          {(["price", "mc"] as const).map((m) => (
            <button key={m} onClick={() => setMode(m)} disabled={m === "mc" && !supply}
              className={cn("rounded-full px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider transition disabled:opacity-30", mode === m ? "bg-accent text-primary" : "text-muted-foreground hover:text-foreground")}>{m === "price" ? "Price" : "MCap"}</button>
          ))}
        </div>
        <button onClick={() => api.current?.chart.timeScale().fitContent()} className="grid h-8 w-8 place-items-center rounded-full bg-muted text-muted-foreground transition hover:text-primary" aria-label="Reset zoom"><ScanSearch className="h-4 w-4" /></button>
        <button onClick={() => setFull((f) => !f)} className="grid h-8 w-8 place-items-center rounded-full bg-muted text-muted-foreground transition hover:text-primary" aria-label="Fullscreen">
          {full ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </button>
      </div>
      <div className="num flex flex-wrap gap-x-5 gap-y-1 px-5 pb-1 pt-2 text-[11px] text-muted-foreground">
        {shown && <>
          <span>O <b className="text-foreground">{fmt(shown.open)}</b></span>
          <span>H <b className="text-up">{fmt(shown.high)}</b></span>
          <span>L <b className="text-down">{fmt(shown.low)}</b></span>
          <span>C <b className={shown.close >= shown.open ? "text-up" : "text-down"}>{fmt(shown.close)}</b></span>
          <span>Vol <b className="text-foreground">{usd(shown.volume)}</b></span>
        </>}
        {hi != null && lo != null && <span className="ml-auto">Range <b className="text-down">{fmt(lo)}</b> → <b className="text-up">{fmt(hi)}</b></span>}
        {q.isFetching && <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />}
      </div>
      <div className="relative min-h-0 flex-1">
        <div className="pointer-events-none absolute inset-0 grid place-items-center font-display text-7xl font-bold text-primary/[0.04]">{symbol}</div>
        <div ref={box} className="absolute inset-0" />
        {!q.isLoading && !candles.length && <div className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">No chart data for this pool yet.</div>}
        {q.isLoading && <div className="scanline absolute inset-x-0 top-1/2 h-px" />}
      </div>
    </div>
  );
}
