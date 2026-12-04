import type { Token } from "./dex";

export function toggleFavorite(favorites: string[], mint: string): string[] {
  return favorites.includes(mint) ? favorites.filter((item) => item !== mint) : [...favorites, mint];
}

export function filterFavoriteTokens(tokens: Token[], favorites: string[], onlyFavorites: boolean): Token[] {
  return onlyFavorites ? tokens.filter((token) => favorites.includes(token.mint)) : tokens;
}