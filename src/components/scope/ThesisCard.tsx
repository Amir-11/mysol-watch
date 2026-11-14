import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Check, NotebookPen, Star } from "lucide-react";
import { EMPTY_THESIS, useThesis, type Thesis } from "@/lib/thesis";
import { ago, usd } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export function ThesisCard({ mint, symbol, mc }: { mint: string; symbol: string; mc?: number }) {
  const { thesis, save, saving, ready } = useThesis(mint);
  const [d, setD] = useState<Thesis>(EMPTY_THESIS);
  const [saved, setSaved] = useState(false);
  useEffect(() => setD(thesis), [thesis]);
  const dirty = JSON.stringify({ ...d, updatedAt: 0 }) !== JSON.stringify({ ...thesis, updatedAt: 0 });
  const set = <K extends keyof Thesis>(k: K, v: Thesis[K]) => setD((x) => ({ ...x, [k]: v }));
  const entry = parseMc(d.entryMc), target = parseMc(d.targetMc);
  const progress = entry && target && mc ? Math.max(0, Math.min(100, ((mc - entry) / (target - entry)) * 100)) : null;

  return (
    <div className="glass neon-border rounded-3xl p-5">
      <div className="mb-4 flex items-center gap-2">
        <NotebookPen className="h-4 w-4 text-primary" />
        <h3 className="font-display text-sm font-semibold">My thesis · {symbol}</h3>
        {thesis.updatedAt && <span className="ml-auto text-[11px] text-muted-foreground">saved {ago(thesis.updatedAt)} ago</span>}
      </div>
      <div className="mb-3 flex gap-1 rounded-full bg-muted p-1 text-[11px]">
        {(["watching", "holding", "exited"] as const).map((s) => (
          <button key={s} onClick={() => set("status", s)} className={cn("flex-1 rounded-full py-1.5 capitalize transition", d.status === s ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>{s}</button>
        ))}
      </div>
      <textarea aria-label="Thesis notes" value={d.text} onChange={(e) => set("text", e.target.value)} rows={5} placeholder="Why this coin? Narrative, catalysts, community, risks…"
        className="w-full resize-y rounded-2xl border border-input bg-background/40 p-3 text-sm outline-none transition placeholder:text-muted-foreground/60 focus:border-primary focus:shadow-[var(--glow-primary)]" />
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Field label="Entry MC" value={d.entryMc} onChange={(v) => set("entryMc", v)} placeholder="e.g. 2.5M" />
        <Field label="Target MC" value={d.targetMc} onChange={(v) => set("targetMc", v)} placeholder="e.g. 50M" />
      </div>
      <div className="mt-2"><Field label="I'm wrong if…" value={d.invalidation} onChange={(v) => set("invalidation", v)} placeholder="e.g. loses 1M MC or dev sells" /></div>
      <div className="mt-3 flex items-center gap-2">
        <span className="text-[11px] uppercase tracking-wider text-muted-foreground">Conviction</span>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} onClick={() => set("conviction", n)} aria-label={`Conviction ${n}`}>
            <Star className={cn("h-4 w-4 transition", n <= d.conviction ? "fill-primary text-primary" : "text-muted-foreground")} />
          </button>
        ))}
      </div>
      {progress != null && (
        <div className="mt-4">
          <div className="num mb-1 flex justify-between text-[11px] text-muted-foreground"><span>{usd(entry)}</span><span className="text-foreground">now {usd(mc)}</span><span>{usd(target)}</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-muted"><motion.div className="h-full rounded-full bg-gradient-brand" initial={{ width: 0 }} animate={{ width: `${progress}%` }} transition={{ duration: 0.8 }} /></div>
        </div>
      )}
      <Button disabled={!dirty || saving || !ready} onClick={async () => { if (await save(d)) { setSaved(true); setTimeout(() => setSaved(false), 1500); } }}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-brand py-2 text-sm font-semibold text-primary-foreground transition enabled:hover:brightness-110 disabled:opacity-40">
        <AnimatePresence mode="wait">
          {saved ? <motion.span key="s" initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="flex items-center gap-1"><Check className="h-4 w-4" />Saved</motion.span>
            : <motion.span key="n" initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>Save thesis</motion.span>}
        </AnimatePresence>
      </Button>
    </div>
  );
}

function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className="block">
      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        className="num mt-1 w-full rounded-xl border border-input bg-background/40 px-3 py-2 text-sm outline-none transition placeholder:text-muted-foreground/50 focus:border-primary" />
    </label>
  );
}

export function parseMc(s: string): number | undefined {
  const m = s.trim().replace(/[$,\s]/g, "").match(/^(\d*\.?\d+)([kmb])?$/i);
  if (!m) return undefined;
  const mult = { k: 1e3, m: 1e6, b: 1e9 }[(m[2] ?? "").toLowerCase() as "k"] ?? 1;
  return Number(m[1]) * mult;
}
