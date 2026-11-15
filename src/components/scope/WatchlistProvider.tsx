import type React from "react";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { changeSavedWatchlist, initializeSavedWatchlist } from "@/lib/watchlist-store";
import { clearLegacyWatchlist, readLegacyWatchlist, STARTER_COINS, type SavedWatchlist, type Thesis } from "@/lib/watchlist-data";

type WatchlistContextValue = {
  user: User | null;
  list: string[];
  theses: Record<string, Thesis>;
  ready: boolean;
  saving: boolean;
  error: string | null;
  authOpen: boolean;
  setAuthOpen: (open: boolean) => void;
  retry: () => void;
  add: (mint: string) => Promise<boolean>;
  remove: (mint: string) => Promise<boolean>;
  saveThesis: (mint: string, thesis: Thesis) => Promise<boolean>;
  signOut: () => Promise<void>;
};
// Keep one context across hot reloads so the root provider and pages always match.
const contextStore = globalThis as typeof globalThis & { __digdeepitWatchlistContext?: React.Context<WatchlistContextValue | null> };
const WatchlistContext = (contextStore.__digdeepitWatchlistContext ??= createContext<WatchlistContextValue | null>(null));
const EMPTY: SavedWatchlist = { mints: [], theses: {} };

export function WatchlistProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [data, setData] = useState<SavedWatchlist>(EMPTY);
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const identity = useRef<string | null>(null);
  const loadedFor = useRef<string | null>(null);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    let active = true;
    let authEventReceived = false;
    supabase.auth.getSession().then(({ data: sessionData, error: authError }) => {
      if (!active || authEventReceived) return;
      if (authError) setError("Your account could not be loaded. Please retry sign-in.");
      identity.current = sessionData.session?.user.id ?? null;
      setUser(sessionData.session?.user ?? null);
      setAuthReady(true);
    });
    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      if (!["INITIAL_SESSION", "SIGNED_IN", "SIGNED_OUT", "USER_UPDATED"].includes(event)) return;
      authEventReceived = true;
      const nextId = session?.user.id ?? null;
      if (identity.current !== nextId) {
        identity.current = nextId;
        loadedFor.current = null;
        setData(EMPTY);
        setReady(false);
        setPending(0);
      }
      setUser(session?.user ?? null);
      setAuthReady(true);
      if (event !== "INITIAL_SESSION") {
        void router.invalidate();
        if (event !== "SIGNED_OUT") void queryClient.invalidateQueries();
      }
    });
    return () => { active = false; subscription.subscription.unsubscribe(); };
  }, [router, queryClient]);

  useEffect(() => {
    if (!authReady) return;
    let active = true;
    setReady(false);
    setError(null);
    loadedFor.current = null;
    if (!user) {
      const legacy = readLegacyWatchlist();
      let hasLegacy = false;
      try { hasLegacy = localStorage.getItem("memescope.watchlist.v1") !== null; } catch { /* Browser storage unavailable. */ }
      setData({ ...legacy, mints: hasLegacy ? legacy.mints : STARTER_COINS });
      setReady(true);
      return;
    }
    initializeSavedWatchlist(user.id, readLegacyWatchlist()).then((saved) => {
      if (!active || identity.current !== user.id) return;
      setData(saved);
      loadedFor.current = user.id;
      try { clearLegacyWatchlist(); } catch { /* Cloud save already succeeded. */ }
      setReady(true);
      setAuthOpen(false);
    }).catch(() => {
      if (active) setError("Couldn’t load your saved watchlist. Your coins are safe; retry to reconnect.");
    });
    return () => { active = false; };
  }, [authReady, user?.id, attempt]);

  const mutate = useCallback((operation: "add" | "remove" | "thesis", mint: string, thesis?: Thesis): Promise<boolean> => {
    const owner = identity.current;
    if (!owner) { setAuthOpen(true); return Promise.resolve(false); }
    if (loadedFor.current !== owner) return Promise.resolve(false);
    setPending((n) => n + 1);
    const result = queue.current.then(async () => {
      if (identity.current !== owner) return false;
      try {
        const saved = await changeSavedWatchlist(operation, mint, thesis);
        if (identity.current !== owner) return false;
        setData(saved);
        setError(null);
        return true;
      } catch {
        if (identity.current === owner) toast.error("Not saved. Check your connection and try again.");
        return false;
      } finally {
        if (identity.current === owner) setPending((n) => Math.max(0, n - 1));
      }
    });
    queue.current = result;
    return result;
  }, []);

  async function signOut() {
    await queue.current;
    await queryClient.cancelQueries();
    queryClient.clear();
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) { toast.error("Couldn’t sign out. Please try again."); return; }
    setData(EMPTY);
    await router.invalidate();
  }

  return <WatchlistContext.Provider value={{ user, list: data.mints, theses: data.theses, ready, saving: pending > 0, error, authOpen, setAuthOpen, retry: () => setAttempt((n) => n + 1), add: (mint) => mutate("add", mint), remove: (mint) => mutate("remove", mint), saveThesis: (mint, thesis) => mutate("thesis", mint, { ...thesis, updatedAt: Date.now() }), signOut }}>{children}</WatchlistContext.Provider>;
}

export function useSavedWatchlist() {
  const context = useContext(WatchlistContext);
  if (!context) throw new Error("WatchlistProvider is required.");
  return context;
}