import { describe, expect, it } from "vitest";
import { filterFavoriteTokens, toggleFavorite } from "@/lib/favorites";
import type { Token } from "@/lib/dex";

describe("favorite bubble watchlist", () => {
  it("toggles a coin without creating duplicate favorites", () => {
    expect(toggleFavorite([], "bonk")).toEqual(["bonk"]);
    expect(toggleFavorite(["bonk", "wif"], "bonk")).toEqual(["wif"]);
  });

  it("filters another bubble watchlist to only starred coins", () => {
    const tokens = [{ mint: "bonk" }, { mint: "wif" }] as Token[];
    expect(filterFavoriteTokens(tokens, ["wif"], true).map((token) => token.mint)).toEqual(["wif"]);
    expect(filterFavoriteTokens(tokens, ["wif"], false).map((token) => token.mint)).toEqual(["bonk", "wif"]);
    expect(filterFavoriteTokens(tokens, [], true)).toEqual([]);
  });
});