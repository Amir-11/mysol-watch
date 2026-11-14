import { useSavedWatchlist } from "@/components/scope/WatchlistProvider";
import { EMPTY_THESIS, type Thesis } from "./watchlist-data";
export { EMPTY_THESIS, type Thesis } from "./watchlist-data";

export function useThesis(mint: string) {
  const { theses, saveThesis, saving, ready } = useSavedWatchlist();
  return { thesis: theses[mint] ?? EMPTY_THESIS, save: (thesis: Thesis) => saveThesis(mint, thesis), saving, ready };
}

export function useThesisMap() {
  return useSavedWatchlist().theses;
}
