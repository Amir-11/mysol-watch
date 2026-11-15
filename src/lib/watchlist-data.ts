export type Thesis = {
  text: string;
  conviction: number;
  status: "watching" | "holding" | "exited";
  entryMc: string;
  targetMc: string;
  invalidation: string;
  updatedAt: number | null;
};

export type SavedWatchlist = { mints: string[]; theses: Record<string, Thesis> };
export const EMPTY_THESIS: Thesis = { text: "", conviction: 3, status: "watching", entryMc: "", targetMc: "", invalidation: "", updatedAt: null };
export const LEGACY_COINS_KEY = "memescope.watchlist.v1";
export const LEGACY_THESES_KEY = "memescope.thesis.v1";
export const STARTER_COINS = [
  "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
  "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm",
  "7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr",
];

export function validMints(value: unknown): string[] {
  return Array.isArray(value) ? [...new Set(value.filter((m): m is string => typeof m === "string" && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(m)))] : [];
}

export function validTheses(value: unknown): Record<string, Thesis> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const result: Record<string, Thesis> = {};
  for (const [mint, raw] of Object.entries(value)) {
    if (!validMints([mint]).length || !raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const t = raw as Record<string, unknown>;
    result[mint] = {
      text: typeof t["text"] === "string" ? t["text"] : "",
      conviction: typeof t["conviction"] === "number" && t["conviction"] >= 1 && t["conviction"] <= 5 ? t["conviction"] : 3,
      status: t["status"] === "holding" || t["status"] === "exited" ? t["status"] : "watching",
      entryMc: typeof t["entryMc"] === "string" ? t["entryMc"] : "",
      targetMc: typeof t["targetMc"] === "string" ? t["targetMc"] : "",
      invalidation: typeof t["invalidation"] === "string" ? t["invalidation"] : "",
      updatedAt: typeof t["updatedAt"] === "number" ? t["updatedAt"] : null,
    };
  }
  return result;
}

export function readLegacyWatchlist(): SavedWatchlist {
  function read(key: string): unknown {
    try { return JSON.parse(localStorage.getItem(key) ?? "null"); } catch { return null; }
  }
  return { mints: validMints(read(LEGACY_COINS_KEY)), theses: validTheses(read(LEGACY_THESES_KEY)) };
}

export function clearLegacyWatchlist() {
  localStorage.removeItem(LEGACY_COINS_KEY);
  localStorage.removeItem(LEGACY_THESES_KEY);
}