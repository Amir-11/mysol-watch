import { beforeEach, describe, expect, it, vi } from "vitest";
import { EMPTY_THESIS, LEGACY_COINS_KEY, LEGACY_THESES_KEY, readLegacyWatchlist } from "@/lib/watchlist-data";

const backend = vi.hoisted(() => ({ select: vi.fn(), rpc: vi.fn(), upsert: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  from: () => ({ select: () => ({ eq: () => ({ maybeSingle: backend.select }) }), upsert: backend.upsert }),
  rpc: backend.rpc,
} }));
import { initializeSavedWatchlist, loadSavedWatchlist, changeSavedWatchlist } from "@/lib/watchlist-store";

const mint = "So11111111111111111111111111111111111111112";
const bonk = "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263";
const thesis = { ...EMPTY_THESIS, text: "Long-term conviction", updatedAt: 123 };
beforeEach(() => { localStorage.clear(); vi.clearAllMocks(); });

describe("Permanent watchlist storage", () => {
  it("reads saved coins and theses from the database after browser storage is cleared", async () => {
    localStorage.setItem(LEGACY_COINS_KEY, JSON.stringify([mint]));
    localStorage.setItem(LEGACY_THESES_KEY, JSON.stringify({ [mint]: thesis }));
    localStorage.clear();
    backend.select.mockResolvedValue({ data: { mints: [mint], theses: { [mint]: thesis } }, error: null });
    expect(await loadSavedWatchlist("owner")).toEqual({ mints: [mint], theses: { [mint]: thesis } });
  });

  it("imports existing browser coins and theses into an account", async () => {
    backend.select.mockResolvedValueOnce({ data: null, error: null }).mockResolvedValueOnce({ data: { mints: [mint], theses: { [mint]: thesis } }, error: null });
    backend.upsert.mockResolvedValue({ error: null });
    await initializeSavedWatchlist("owner", { mints: [mint], theses: { [mint]: thesis } });
    expect(backend.upsert).toHaveBeenCalledWith({ user_id: "owner", mints: [mint], theses: { [mint]: thesis } }, { onConflict: "user_id", ignoreDuplicates: true });
  });

  it("does not overwrite an existing database thesis with an older browser thesis", async () => {
    backend.select.mockResolvedValue({ data: { mints: [mint], theses: { [mint]: thesis } }, error: null });
    await initializeSavedWatchlist("owner", { mints: [mint], theses: { [mint]: { ...thesis, text: "Old local note" } } });
    expect(backend.rpc).not.toHaveBeenCalled();
  });

  it("imports extra local coins without replacing coins already saved online", async () => {
    backend.select.mockResolvedValue({ data: { mints: [bonk], theses: {} }, error: null });
    backend.rpc.mockResolvedValue({ data: [{ mints: [mint, bonk], theses: {} }], error: null });
    const saved = await initializeSavedWatchlist("owner", { mints: [mint], theses: {} });
    expect(backend.rpc).toHaveBeenCalledWith("mutate_watchlist", { operation: "add", mint });
    expect(saved.mints).toEqual([mint, bonk]);
  });

  it("rejects failed writes instead of pretending a coin was saved", async () => {
    backend.rpc.mockResolvedValue({ data: null, error: new Error("offline") });
    await expect(changeSavedWatchlist("add", mint)).rejects.toThrow("offline");
  });

  it("never recreates deleted coins from starter data after clearing cache", async () => {
    backend.select.mockResolvedValue({ data: { mints: [], theses: {} }, error: null });
    const saved = await initializeSavedWatchlist("owner", readLegacyWatchlist());
    expect(saved.mints).toEqual([]);
    expect(backend.rpc).not.toHaveBeenCalled();
    expect(backend.upsert).not.toHaveBeenCalled();
  });
});