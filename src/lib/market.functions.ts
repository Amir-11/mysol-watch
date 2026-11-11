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
