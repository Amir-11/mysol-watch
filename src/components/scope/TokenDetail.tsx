import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, Globe, Send, ShieldAlert, ShieldCheck, Twitter, Loader2, AlertTriangle } from "lucide-react";
import { useState } from "react";
import type { Token } from "@/lib/dex";
import { getSecurity, getTrades } from "@/lib/market.functions";
import { ago, num, price, short, usd } from "@/lib/format";
import { cn } from "@/lib/utils";
import { TokenAvatar } from "./TokenAvatar";
import { Change } from "./Change";
import { Copy } from "./Copy";

type TF = "m5" | "h1" | "h6" | "h24";
const TFL: Record<TF, string> = { m5: "5m", h1: "1h", h6: "6h", h24: "24h" };

function Stat({ label, value, sub }: { label: string; value: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="rounded-md border border-border bg-card px-3 py-2">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="num mt-0.5 text-sm font-semibold">{value}</div>
      {sub && <div className="num text-[11px] text-muted-foreground">{sub}</div>}
    </div>
  );
}

export function TokenDetail({ token }: { token: Token }) {
  const p = token.best;
  const [tf, setTf] = useState<TF>("h24");
  const [tab, setTab] = useState<"trades" | "holders" | "security" | "pools">("trades");
  const sec = useServerFn(getSecurity);
  const trd = useServerFn(getTrades);

  const security = useQuery({ queryKey: ["sec", token.mint], queryFn: () => sec({ data: { mint: token.mint } }), staleTime: 60_000 });
  const trades = useQuery({
    queryKey: ["trades", p.pairAddress], queryFn: () => trd({ data: { pair: p.pairAddress, base: token.mint } }),
    refetchInterval: 15_000, enabled: tab === "trades",
  });

  const tx = p.txns[tf];
  const buyPct = tx.buys + tx.sells ? (tx.buys / (tx.buys + tx.sells)) * 100 : 50;
  const s = security.data;
  const top10 = s?.topHolders.slice(0, 10).reduce((a, h) => a + h.pct, 0);
  const socials = [
    ...(p.info?.websites ?? []).map((w) => ({ url: w.url, icon: Globe, label: w.label || "Website" })),
    ...(p.info?.socials ?? []).map((x) => ({ url: x.url, icon: x.type === "twitter" ? Twitter : x.type === "telegram" ? Send : Globe, label: x.type })),
  ];

  return (
    <div className="flex h-full min-h-0 flex-col overflow-y-auto">
      {/* Header */}
      <div className="relative border-b border-border">
        {p.info?.header && (
          <img src={p.info.header} alt="" className="absolute inset-0 h-full w-full object-cover opacity-15" />
        )}
        <div className="relative flex flex-wrap items-center gap-4 px-5 py-4">
          <TokenAvatar src={p.info?.imageUrl} symbol={p.baseToken.symbol} className="h-14 w-14 rounded-lg" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight">{p.baseToken.symbol}</h1>
              <span className="truncate text-sm text-muted-foreground">{p.baseToken.name}</span>
              <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px] uppercase text-muted-foreground">{p.dexId}</span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              <Copy text={token.mint} label={short(token.mint)} />
              <span>Age <span className="num text-foreground">{ago(p.pairCreatedAt)}</span></span>
              {socials.map((x) => (
                <a key={x.url} href={x.url} target="_blank" rel="noreferrer" title={x.label} className="hover:text-foreground"><x.icon className="h-3.5 w-3.5" /></a>
              ))}
            </div>
          </div>
          <div className="ml-auto text-right">
            <div className="num text-2xl font-bold">{price(p.priceUsd)}</div>
            <div className="flex justify-end gap-3 text-xs">
              {(Object.keys(TFL) as TF[]).map((k) => (
                <span key={k} className="text-muted-foreground">{TFL[k]} <Change v={p.priceChange[k]} /></span>
              ))}
            </div>
          </div>
          <div className="flex w-full flex-wrap gap-2">
            <a href={`https://jup.ag/swap/SOL-${token.mint}`} target="_blank" rel="noreferrer" className="glow rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground">Trade on Jupiter</a>
            {[
              ["DexScreener", p.url], ["Solscan", `https://solscan.io/token/${token.mint}`],
              ["Birdeye", `https://birdeye.so/token/${token.mint}?chain=solana`], ["RugCheck", `https://rugcheck.xyz/tokens/${token.mint}`],
            ].map(([l, u]) => (
              <a key={l} href={u} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-md border border-border bg-secondary px-3 py-1.5 text-xs font-medium hover:bg-accent">
                {l} <ExternalLink className="h-3 w-3" />
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-2 p-4 sm:grid-cols-4 xl:grid-cols-8">
        <Stat label="Market cap" value={usd(p.marketCap)} />
        <Stat label="FDV" value={usd(p.fdv)} />
        <Stat label="Liquidity" value={usd(p.liquidity?.usd)} sub={`${num(p.liquidity?.quote)} ${p.quoteToken.symbol}`} />
        <Stat label="Volume 24h" value={usd(p.volume.h24)} sub={`1h ${usd(p.volume.h1)}`} />
        <Stat label="Holders" value={s ? num(s.totalHolders) : security.isLoading ? "…" : "—"} />
        <Stat label="Top 10" value={top10 != null ? `${top10.toFixed(1)}%` : "—"} />
        <Stat label="Risk score" value={s?.score != null ? `${s.score}/100` : "—"} sub={s ? (s.score! <= 30 ? "Lower risk" : s.score! <= 60 ? "Medium" : "High") : undefined} />
        <Stat label={`Price ${p.quoteToken.symbol}`} value={Number(p.priceNative).toPrecision(4)} />
      </div>

      {/* Chart */}
      <div className="px-4">
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <iframe
            key={p.pairAddress}
            title="Price chart"
            src={`https://dexscreener.com/solana/${p.pairAddress}?embed=1&loadChartSettings=0&trades=0&tabs=0&info=0&chartLeftToolbar=0&chartTheme=dark&theme=dark&chartStyle=1&chartType=usd&interval=15`}
            className="h-[460px] w-full"
          />
        </div>
      </div>

      {/* Txns */}
      <div className="px-4 pt-4">
        <div className="rounded-lg border border-border bg-card p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Transactions</span>
            <div className="flex gap-0.5 rounded-md bg-muted p-0.5">
              {(Object.keys(TFL) as TF[]).map((k) => (
                <button key={k} onClick={() => setTf(k)} className={cn("rounded px-2 py-0.5 text-[11px]", tf === k ? "bg-accent text-foreground" : "text-muted-foreground")}>{TFL[k]}</button>
              ))}
            </div>
          </div>
          <div className="num flex justify-between text-xs">
            <span className="text-up">{num(tx.buys)} buys</span>
            <span>Vol {usd(p.volume[tf])}</span>
            <span className="text-down">{num(tx.sells)} sells</span>
          </div>
          <div className="mt-1.5 flex h-1.5 overflow-hidden rounded-full bg-down">
            <div className="bg-up" style={{ width: `${buyPct}%` }} />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="p-4">
        <div className="flex gap-1 border-b border-border">
          {([["trades", "Live trades"], ["holders", "Top holders"], ["security", "Security"], ["pools", `Pools (${token.pairs.length})`]] as const).map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)}
              className={cn("-mb-px border-b-2 px-3 py-2 text-sm font-medium", tab === k ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>{l}</button>
          ))}
        </div>

        {tab === "trades" && (
          <Table head={["Age", "Type", "USD", p.baseToken.symbol, "Price", "Maker"]} loading={trades.isLoading} empty={!trades.data?.length}>
            {trades.data?.map((t) => (
              <tr key={t.tx} className="border-b border-border/50">
                <td className="py-1.5 text-muted-foreground">{ago(t.at)}</td>
                <td className={t.kind === "buy" ? "text-up" : "text-down"}>{t.kind === "buy" ? "Buy" : "Sell"}</td>
                <td className={t.kind === "buy" ? "text-up" : "text-down"}>{usd(t.usd, false)}</td>
                <td>{num(t.amount)}</td>
                <td>{price(t.price)}</td>
                <td><a href={`https://solscan.io/tx/${t.tx}`} target="_blank" rel="noreferrer" className="hover:text-primary">{short(t.wallet)}</a></td>
              </tr>
            ))}
          </Table>
        )}

        {tab === "holders" && (
          <Table head={["#", "Owner", "Amount", "%", ""]} loading={security.isLoading} empty={!s?.topHolders.length}>
            {s?.topHolders.map((h, i) => (
              <tr key={h.address} className="border-b border-border/50">
                <td className="py-1.5 text-muted-foreground">{i + 1}</td>
                <td><a href={`https://solscan.io/account/${h.owner}`} target="_blank" rel="noreferrer" className="hover:text-primary">{short(h.owner)}</a>
                  {h.insider && <span className="ml-2 rounded bg-warn/15 px-1 text-[10px] text-warn">insider</span>}</td>
                <td>{num(h.uiAmount)}</td>
                <td className="w-40">
                  <div className="flex items-center gap-2"><span className="w-12">{h.pct.toFixed(2)}%</span>
                    <div className="h-1 flex-1 rounded bg-muted"><div className="h-1 rounded bg-primary" style={{ width: `${Math.min(100, h.pct * 2)}%` }} /></div></div>
                </td>
                <td><Copy text={h.owner} /></td>
              </tr>
            ))}
          </Table>
        )}

        {tab === "security" && (
          <div className="mt-3 space-y-3">
            {security.isLoading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
            {!security.isLoading && !s && <p className="text-sm text-muted-foreground">Security report unavailable for this token right now.</p>}
            {s && (
              <>
                <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                  <Flag ok={!s.mintAuthority} label="Mint authority" good="Revoked" bad="Enabled" />
                  <Flag ok={!s.freezeAuthority} label="Freeze authority" good="Revoked" bad="Enabled" />
                  <Flag ok={(s.lpLockedPct ?? 0) >= 90} label="LP locked/burned" good={`${(s.lpLockedPct ?? 0).toFixed(0)}%`} bad={`${(s.lpLockedPct ?? 0).toFixed(0)}%`} />
                  <Flag ok={!s.insiders && !s.rugged} label="Insiders / rug" good="None detected" bad={s.rugged ? "Rugged" : "Insiders found"} />
                </div>
                <div className="num text-xs text-muted-foreground">
                  Creator {s.creator ? <a className="hover:text-primary" href={`https://solscan.io/account/${s.creator}`} target="_blank" rel="noreferrer">{short(s.creator)}</a> : "—"}
                  {s.launchpad && <> · Launchpad {s.launchpad}</>}
                </div>
                {s.risks.length === 0 ? <p className="text-sm text-up">No risks flagged.</p> : s.risks.map((r) => (
                  <div key={r.name} className={cn("flex gap-3 rounded-md border px-3 py-2", r.level === "danger" ? "border-down/40 bg-down/10" : "border-warn/30 bg-warn/5")}>
                    <AlertTriangle className={cn("mt-0.5 h-4 w-4 shrink-0", r.level === "danger" ? "text-down" : "text-warn")} />
                    <div><div className="text-sm font-medium">{r.name} {r.value && <span className="num text-xs text-muted-foreground">{r.value}</span>}</div>
                      <div className="text-xs text-muted-foreground">{r.description}</div></div>
                  </div>
                ))}
              </>
            )}
          </div>
        )}

        {tab === "pools" && (
          <Table head={["DEX", "Pair", "Liquidity", "Vol 24h", "24h", ""]} loading={false} empty={false}>
            {token.pairs.map((x) => (
              <tr key={x.pairAddress} className="border-b border-border/50">
                <td className="py-1.5 uppercase">{x.dexId}</td>
                <td>{x.baseToken.symbol}/{x.quoteToken.symbol}</td>
                <td>{usd(x.liquidity?.usd)}</td>
                <td>{usd(x.volume.h24)}</td>
                <td><Change v={x.priceChange.h24} /></td>
                <td><a href={x.url} target="_blank" rel="noreferrer"><ExternalLink className="h-3 w-3 text-muted-foreground hover:text-foreground" /></a></td>
              </tr>
            ))}
          </Table>
        )}
      </div>
    </div>
  );
}

function Flag({ ok, label, good, bad }: { ok: boolean; label: string; good: string; bad: string }) {
  const I = ok ? ShieldCheck : ShieldAlert;
  return (
    <div className={cn("rounded-md border px-3 py-2", ok ? "border-up/30 bg-up/5" : "border-down/40 bg-down/10")}>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className={cn("mt-1 flex items-center gap-1.5 text-sm font-semibold", ok ? "text-up" : "text-down")}><I className="h-4 w-4" />{ok ? good : bad}</div>
    </div>
  );
}

function Table({ head, children, loading, empty }: { head: string[]; children: React.ReactNode; loading: boolean; empty: boolean }) {
  if (loading) return <div className="py-8"><Loader2 className="mx-auto h-4 w-4 animate-spin text-muted-foreground" /></div>;
  if (empty) return <p className="py-8 text-center text-sm text-muted-foreground">No data available.</p>;
  return (
    <div className="mt-2 overflow-x-auto">
      <table className="num w-full text-left text-xs">
        <thead><tr className="text-[10px] uppercase tracking-wider text-muted-foreground">{head.map((h, i) => <th key={i} className="py-2 font-medium">{h}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
