export type Pair = {
  dexId: string; url: string; pairAddress: string; labels?: string[];
  baseToken: { address: string; name: string; symbol: string };
  quoteToken: { address: string; name: string; symbol: string };
  priceNative: string; priceUsd?: string;
  txns: Record<"m5" | "h1" | "h6" | "h24", { buys: number; sells: number }>;
  volume: Record<"m5" | "h1" | "h6" | "h24", number>;
  priceChange: Partial<Record<"m5" | "h1" | "h6" | "h24", number>>;
  liquidity?: { usd: number; base: number; quote: number };
  fdv?: number; marketCap?: number; pairCreatedAt?: number;
  info?: { imageUrl?: string; header?: string; websites?: { url: string; label: string }[]; socials?: { url: string; type: string }[] };
  boosts?: { active: number };
};

export type Token = { mint: string; best: Pair; pairs: Pair[] };

/** Batch-fetch DexScreener pairs (max 30 per call) and keep the most liquid pair per token. */
export async function fetchTokens(mints: string[]): Promise<Record<string, Token>> {
  const out: Record<string, Token> = {};
  for (let i = 0; i < mints.length; i += 30) {
    const chunk = mints.slice(i, i + 30);
    const r = await fetch(`https://api.dexscreener.com/tokens/v1/solana/${chunk.join(",")}`);
    if (!r.ok) throw new Error("DexScreener unavailable");
    const pairs: Pair[] = await r.json();
    for (const p of pairs) {
      const m = chunk.find((c) => c === p.baseToken.address) ?? null;
      if (!m) continue;
      (out[m] ??= { mint: m, best: p, pairs: [] }).pairs.push(p);
    }
  }
  for (const t of Object.values(out)) {
    t.pairs.sort((a, b) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0));
    t.best = t.pairs[0]!;
  }
  return out;
}

export const isMint = (s: string) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s);
