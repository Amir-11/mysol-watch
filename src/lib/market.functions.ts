import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const mint = z.string().regex(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/);

async function getJson(url: string) {
  const r = await fetch(url, { headers: { accept: "application/json" } });
  if (!r.ok) throw new Error(`Upstream ${r.status}`);
  return r.json();
}

export type RugReport = {
  score: number | null;
  rugged: boolean;
  totalHolders: number | null;
  mintAuthority: string | null;
  freezeAuthority: string | null;
  creator: string | null;
  supply: number | null;
  decimals: number | null;
  lpLockedPct: number | null;
  insiders: boolean;
  launchpad: string | null;
  risks: { name: string; description: string; level: string; value: string }[];
  topHolders: { owner: string; address: string; pct: number; uiAmount: number; insider: boolean }[];
};

export const getSecurity = createServerFn({ method: "GET" })
  .inputValidator((d: { mint: string }) => ({ mint: mint.parse(d.mint) }))
  .handler(async ({ data }): Promise<RugReport | null> => {
    try {
      const d = await getJson(`https://api.rugcheck.xyz/v1/tokens/${data.mint}/report`);
      const markets = Array.isArray(d.markets) ? d.markets : [];
      const lp = markets.map((m: any) => m?.lp?.lpLockedPct).filter((x: any) => typeof x === "number");
      return {
        score: d.score_normalised ?? null,
        rugged: !!d.rugged,
        totalHolders: d.totalHolders ?? null,
        mintAuthority: d.mintAuthority ?? null,
        freezeAuthority: d.freezeAuthority ?? null,
        creator: d.creator ?? null,
        supply: d.token?.supply ?? null,
        decimals: d.token?.decimals ?? null,
        lpLockedPct: lp.length ? Math.max(...lp) : null,
        insiders: !!d.graphInsidersDetected,
        launchpad: d.launchpad?.name ?? d.deployPlatform ?? null,
        risks: (d.risks ?? []).map((r: any) => ({
          name: String(r.name ?? ""), description: String(r.description ?? ""),
          level: String(r.level ?? ""), value: String(r.value ?? ""),
        })),
        topHolders: (d.topHolders ?? []).slice(0, 20).map((h: any) => ({
          owner: h.owner, address: h.address, pct: h.pct, uiAmount: h.uiAmount, insider: !!h.insider,
        })),
      };
    } catch {
      return null;
    }
  });

export type Trade = {
  kind: "buy" | "sell"; usd: number; price: number; amount: number; wallet: string; tx: string; at: string;
};

export const getTrades = createServerFn({ method: "GET" })
  .inputValidator((d: { pair: string; base: string }) => ({ pair: mint.parse(d.pair), base: mint.parse(d.base) }))
  .handler(async ({ data }): Promise<Trade[]> => {
    try {
      const d = await getJson(`https://api.geckoterminal.com/api/v2/networks/solana/pools/${data.pair}/trades`);
      return (d.data ?? []).slice(0, 50).map((t: any) => {
        const a = t.attributes;
        const buy = a.kind === "buy";
        return {
          kind: buy ? "buy" : "sell",
          usd: Number(a.volume_in_usd),
          price: Number(buy ? a.price_to_in_usd : a.price_from_in_usd),
          amount: Number(buy ? a.to_token_amount : a.from_token_amount),
          wallet: a.tx_from_address,
          tx: a.tx_hash,
          at: a.block_timestamp,
        };
      });
    } catch {
      return [];
    }
  });

export type Candle = { time: number; open: number; high: number; low: number; close: number; volume: number };
const TFS = {
  "1m": ["minute", 1], "5m": ["minute", 5], "15m": ["minute", 15],
  "1h": ["hour", 1], "4h": ["hour", 4], "1d": ["day", 1],
} as const;
export type ChartTF = keyof typeof TFS;

export const getOhlcv = createServerFn({ method: "GET" })
  .inputValidator((d: { pair: string; tf: ChartTF }) => ({ pair: mint.parse(d.pair), tf: z.enum(["1m", "5m", "15m", "1h", "4h", "1d"]).parse(d.tf) }))
  .handler(async ({ data }): Promise<Candle[]> => {
    const [unit, agg] = TFS[data.tf];
    try {
      const d = await getJson(`https://api.geckoterminal.com/api/v2/networks/solana/pools/${data.pair}/ohlcv/${unit}?aggregate=${agg}&limit=300&currency=usd`);
      const list: number[][] = d.data?.attributes?.ohlcv_list ?? [];
      return list
        .map(([t, o, h, l, c, v]) => ({ time: t!, open: o!, high: h!, low: l!, close: c!, volume: v! }))
        .filter((c) => [c.open, c.high, c.low, c.close].every((x) => Number.isFinite(x) && x > 0))
        .sort((a, b) => a.time - b.time)
        .filter((c, i, arr) => i === 0 || c.time !== arr[i - 1]!.time);
    } catch {
      return [];
    }
  });

export type XPost = { id: string; text: string; at: string; author: string; name: string; avatar?: string; likes: number; reposts: number; replies: number };
export type XFeed = { configured: boolean; error?: string; posts: XPost[]; topics: { tag: string; count: number }[] };

/** Recent X posts mentioning the coin's CA or ticker, via the X connector when linked. */
export const getXFeed = createServerFn({ method: "GET" })
  .inputValidator((d: { mint: string; symbol: string }) => ({
    mint: mint.parse(d.mint),
    symbol: String(d.symbol ?? "").replace(/[^A-Za-z0-9_]/g, "").slice(0, 20),
  }))
  .handler(async ({ data }): Promise<XFeed> => {
    const L = process.env["LOVABLE_API_KEY"], X = process.env["X_API_KEY"];
    if (!L || !X) return { configured: false, posts: [], topics: [] };
    const query = `(${data.mint}${data.symbol.length >= 2 ? ` OR "$${data.symbol}"` : ""}) -is:retweet`;
    const qs = new URLSearchParams({
      query, max_results: "25", "tweet.fields": "created_at,public_metrics,author_id,entities",
      expansions: "author_id", "user.fields": "username,name,profile_image_url",
    });
    const r = await fetch(`https://connector-gateway.lovable.dev/x/tweets/search/recent?${qs}`, {
      headers: { Authorization: `Bearer ${L}`, "X-Connection-Api-Key": X },
    });
    if (!r.ok) {
      const body = await r.text();
      console.error(`X search failed [${r.status}]: ${body}`);
      return { configured: true, error: `X returned ${r.status}`, posts: [], topics: [] };
    }
    const d: any = await r.json();
    const users = new Map<string, any>((d.includes?.users ?? []).map((u: any) => [u.id, u]));
    const posts: XPost[] = (d.data ?? []).map((t: any) => {
      const u = users.get(t.author_id) ?? {};
      return {
        id: t.id, text: t.text, at: t.created_at, author: u.username ?? "", name: u.name ?? "", avatar: u.profile_image_url,
        likes: t.public_metrics?.like_count ?? 0, reposts: t.public_metrics?.retweet_count ?? 0, replies: t.public_metrics?.reply_count ?? 0,
      };
    });
    const counts = new Map<string, number>();
    for (const p of posts) for (const m of p.text.match(/[#$][A-Za-z][\w]{1,24}/g) ?? []) {
      const k = m.toLowerCase();
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    const topics = [...counts].map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count).slice(0, 12);
    return { configured: true, posts, topics };
  });
