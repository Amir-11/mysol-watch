import { supabase } from "@/integrations/supabase/client";
import { validMints, validTheses, type SavedWatchlist, type Thesis } from "./watchlist-data";

function normalize(row: { mints: unknown; theses: unknown }): SavedWatchlist {
  return { mints: validMints(row.mints), theses: validTheses(row.theses) };
}

export async function loadSavedWatchlist(userId: string): Promise<SavedWatchlist | null> {
  const { data, error } = await supabase.from("user_watchlists").select("mints, theses").eq("user_id", userId).maybeSingle();
  if (error) throw error;
  return data ? normalize(data) : null;
}

export async function changeSavedWatchlist(operation: "add" | "remove" | "thesis", mint: string, thesis?: Thesis): Promise<SavedWatchlist> {
  const { data, error } = await supabase.rpc("mutate_watchlist", { operation, mint, ...(thesis ? { thesis } : {}) });
  if (error) throw error;
  const row = data?.[0];
  if (!row) throw new Error("Your watchlist could not be saved. Please retry.");
  return normalize(row);
}

/** Only import old browser data; the database wins if a thesis is already saved. */
export async function initializeSavedWatchlist(userId: string, legacy: SavedWatchlist): Promise<SavedWatchlist> {
  let saved = await loadSavedWatchlist(userId);
  if (!saved) {
    const { error } = await supabase.from("user_watchlists").upsert({ user_id: userId, mints: legacy.mints, theses: legacy.theses }, { onConflict: "user_id", ignoreDuplicates: true });
    if (error) throw error;
    saved = await loadSavedWatchlist(userId);
    if (!saved) throw new Error("Your watchlist could not be loaded. Please retry.");
  }
  for (const mint of [...legacy.mints].reverse()) {
    if (!saved.mints.includes(mint)) saved = await changeSavedWatchlist("add", mint);
  }
  for (const [mint, thesis] of Object.entries(legacy.theses)) {
    if (!saved.theses[mint]) saved = await changeSavedWatchlist("thesis", mint, thesis);
  }
  return saved;
}