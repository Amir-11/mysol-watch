import { useCallback, useEffect, useState } from "react";

const KEY = "memescope.watchlist.v1";
// Real Solana tokens used only for a first visit so the list isn't empty.
const STARTER = [
  "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263", // BONK
  "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm", // WIF
  "7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr", // POPCAT
];

export function useWatchlist() {
  const [list, setList] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const raw = localStorage.getItem(KEY);
    setList(raw ? JSON.parse(raw) : STARTER);
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(list));
  }, [list, ready]);
  const add = useCallback((m: string) => setList((l) => (l.includes(m) ? l : [m, ...l])), []);
  const remove = useCallback((m: string) => setList((l) => l.filter((x) => x !== m)), []);
  return { list, ready, add, remove, setList };
}
