import { useCallback, useEffect, useState } from "react";

export type Thesis = {
  text: string;
  conviction: number; // 1-5
  status: "watching" | "holding" | "exited";
  entryMc: string;
  targetMc: string;
  invalidation: string;
  updatedAt: number | null;
};

const KEY = "memescope.thesis.v1";
export const EMPTY_THESIS: Thesis = { text: "", conviction: 3, status: "watching", entryMc: "", targetMc: "", invalidation: "", updatedAt: null };

function readAll(): Record<string, Thesis> {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "{}"); } catch { return {}; }
}

/** Per-coin editable thesis, saved in this browser. */
export function useThesis(mint: string) {
  const [thesis, setThesis] = useState<Thesis>(EMPTY_THESIS);
  useEffect(() => { setThesis({ ...EMPTY_THESIS, ...readAll()[mint] }); }, [mint]);
  const save = useCallback((t: Thesis) => {
    const next = { ...t, updatedAt: Date.now() };
    const all = readAll();
    all[mint] = next;
    localStorage.setItem(KEY, JSON.stringify(all));
    setThesis(next);
    window.dispatchEvent(new Event("thesis-change"));
  }, [mint]);
  return { thesis, save };
}

/** Which coins have a written thesis (for badges). */
export function useThesisMap() {
  const [map, setMap] = useState<Record<string, Thesis>>({});
  useEffect(() => {
    const f = () => setMap(readAll());
    f();
    window.addEventListener("thesis-change", f);
    return () => window.removeEventListener("thesis-change", f);
  }, []);
  return map;
}
