import { describe, expect, it } from "vitest";
import { coinXLinks, largestHolder, onePercentSupplyValue } from "@/lib/bubble-info";
import type { Token } from "@/lib/dex";
import type { RugReport } from "@/lib/market.functions";

const token = { mint: "coinCA", best: { marketCap: 2_500_000, priceUsd: "0.5" } } as Token;
const report = { supply: 10_000_000_000, decimals: 3, topHolders: [] } as unknown as RugReport;

describe("Bubble financial details", () => {
  it("values 1% of reported supply at the current spot price using token decimals", () => {
    expect(onePercentSupplyValue(token, report)).toBe(50_000);
  });
  it("estimates 1% as market cap times 0.01 when reported supply is unavailable", () => {
    expect(onePercentSupplyValue(token, null)).toBe(25_000);
  });
  it("does not substitute FDV for missing market cap", () => {
    expect(onePercentSupplyValue({ best: { fdv: 9_000_000 } } as Token)).toBeNull();
  });
  it("rejects invalid supply and falls back to market cap", () => {
    expect(onePercentSupplyValue(token, { ...report, supply: -1 })).toBe(25_000);
  });
  it("returns the largest valid holder instead of assuming API order", () => {
    const smaller = { owner: "small", address: "small", pct: 2, uiAmount: 2, insider: false };
    const bigger = { ...smaller, owner: "large", pct: 14.5 };
    expect(largestHolder({ ...report, topHolders: [smaller, bigger, { ...smaller, pct: NaN }] })).toEqual(bigger);
  });
  it("keeps unavailable holder data unknown", () => {
    expect(largestHolder(null)).toBeNull();
  });
  it("uses the verified-domain profile and encodes the coin CA search", () => {
    expect(coinXLinks({ ...token, mint: "coin+CA", best: { ...token.best, info: { socials: [{ type: "twitter", url: "https://x.com/coin" }] } } })).toEqual({ official: "https://x.com/coin", search: "https://x.com/search?q=coin%2BCA&f=live" });
  });
  it("rejects unsafe or lookalike social URLs", () => {
    expect(coinXLinks({ ...token, best: { ...token.best, info: { socials: [{ type: "twitter", url: "https://x.com.evil.test/coin" }] } } }).official).toBeNull();
  });
});
import { athMarketCap } from "@/lib/bubble-info";
describe("athMarketCap", () => {
  it("scales the highest candle by supply", () => { expect(athMarketCap([1, 4, 2], 2, 1000)).toBe(2000); });
  it("never reports below current market cap", () => { expect(athMarketCap([1], 2, 1000)).toBe(1000); });
  it("falls back to market cap without candles", () => { expect(athMarketCap([], 2, 1000)).toBe(1000); });
});
