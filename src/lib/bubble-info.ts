import type { Token } from "./dex";
import type { RugReport } from "./market.functions";

/** Spot valuation only; excludes fees and price impact. Prefer reported total supply. */
export function onePercentSupplyValue(token: Token, report?: RugReport | null): number | null {
  const spot = Number(token.best.priceUsd);
  if (report?.supply != null && Number.isFinite(report.supply) && report.supply >= 0 &&
      report.decimals != null && Number.isInteger(report.decimals) && report.decimals >= 0 && report.decimals <= 30 &&
      Number.isFinite(spot) && spot > 0) {
    const value = (report.supply / 10 ** report.decimals) * 0.01 * spot;
    if (Number.isFinite(value)) return value;
  }
  const mc = token.best.marketCap;
  return mc != null && Number.isFinite(mc) && mc >= 0 ? mc * 0.01 : null;
}

export function largestHolder(report?: RugReport | null) {
  return report?.topHolders.filter((h) => Number.isFinite(h.pct) && h.pct >= 0)
    .reduce<RugReport["topHolders"][number] | null>((top, h) => !top || h.pct > top.pct ? h : top, null) ?? null;
}

export function coinXLinks(token: Token) {
  const official = token.best.info?.socials?.find((social) => {
    if (social.type !== "twitter" && social.type !== "x") return false;
    try {
      const url = new URL(social.url);
      return url.protocol === "https:" && /^(www\.)?(x\.com|twitter\.com)$/.test(url.hostname);
    } catch { return false; }
  });
  return {
    official: official?.url ?? null,
    search: `https://x.com/search?q=${encodeURIComponent(token.mint)}&f=live`,
  };
}
/** ATH market cap from candle highs scaled by current MC/price ratio; never below current MC. */
export function athMarketCap(highs: number[], priceUsd: number, marketCap?: number | null): number | null {
  const mc = marketCap != null && Number.isFinite(marketCap) && marketCap > 0 ? marketCap : null;
  const valid = highs.filter((h) => Number.isFinite(h) && h > 0);
  if (!mc || !Number.isFinite(priceUsd) || priceUsd <= 0 || !valid.length) return mc;
  return Math.max(mc, Math.max(...valid) * (mc / priceUsd));
}
