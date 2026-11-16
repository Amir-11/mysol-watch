import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { ArrowRight, BarChart3, Brain, Hexagon, Mountain, Orbit, ShieldCheck, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PinnedPrices } from "@/components/scope/PinnedPrices";
import { AccountControl } from "@/components/scope/AccountControl";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Digdeepit — Live Solana Memecoin Watchlist" },
      { name: "description", content: "Paste a Solana contract address and instantly get market cap, ATH, charts, holders, security checks and your own thesis." },
      { property: "og:title", content: "Digdeepit — Live Solana Memecoin Watchlist" },
      { property: "og:description", content: "Dig deep into any Solana coin: MC, ATH, pro charts, bubble map, top holders and rug checks." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const FEATURES = [
  { icon: Mountain, title: "ATH tracking", text: "See every coin's all-time-high market cap and how far it sits from the peak." },
  { icon: Orbit, title: "Bubble map", text: "Your whole watchlist as live bubbles, sized by move, market cap or volume." },
  { icon: BarChart3, title: "Pro charts", text: "Candles from 1m to 1d with volume, crosshair and market-cap mode." },
  { icon: Users, title: "Top holders", text: "The 20 biggest wallets, with insiders flagged." },
  { icon: ShieldCheck, title: "Rug checks", text: "Mint and freeze authority, locked liquidity and risk score." },
  { icon: Brain, title: "Your thesis", text: "Write your conviction, entry and target for each coin. It's saved to your account." },
];

function Home() {
  return (
    <div className="space-bg min-h-[100dvh] overflow-x-hidden">
      <header className="flex items-center gap-3 px-4 py-3 md:px-8">
        <span className="flex items-center gap-2.5">
          <span className="glow grid h-8 w-8 place-items-center rounded-xl bg-gradient-brand text-primary-foreground"><Hexagon className="h-4 w-4" strokeWidth={2.5} /></span>
          <span className="font-display text-lg font-extrabold">Dig<span className="text-gradient">deepit</span></span>
        </span>
        <div className="ml-auto"><AccountControl /></div>
      </header>
      <div className="border-y border-border px-4 py-1.5 md:px-8"><PinnedPrices /></div>

      <section className="mx-auto max-w-5xl px-5 pb-16 pt-16 text-center md:pt-28">
        <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          className="mx-auto inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 font-display text-[11px] uppercase tracking-[0.2em] text-primary">
          <span className="pulse-ring h-1.5 w-1.5 rounded-full bg-primary" />Live Solana data
        </motion.p>
        <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}
          className="mt-6 font-display text-4xl font-extrabold leading-[1.05] sm:text-6xl md:text-7xl">
          Paste a CA.<br /><span className="text-gradient">Dig deep.</span>
        </motion.h1>
        <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }}
          className="mx-auto mt-5 max-w-xl text-base text-muted-foreground md:text-lg">
          Your own watchlist for Solana memecoins: market cap, all-time high, charts, holders and security, all from real live data.
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.24 }}
          className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button asChild size="lg" className="glow h-12 w-full px-7 font-display sm:w-auto">
            <Link to="/app">Open watchlist <ArrowRight /></Link>
          </Button>
        </motion.div>
      </section>

      <section className="mx-auto grid max-w-5xl gap-3 px-5 pb-20 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f, i) => (
          <motion.div key={f.title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
            transition={{ delay: i * 0.05 }} className="premium-card rounded-2xl p-5">
            <f.icon className="h-5 w-5 text-primary" />
            <h2 className="mt-3 font-display text-base font-semibold">{f.title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{f.text}</p>
          </motion.div>
        ))}
      </section>
      <footer className="border-t border-border px-5 py-6 text-center text-xs text-muted-foreground">Data from DexScreener, GeckoTerminal and RugCheck. Not financial advice.</footer>
    </div>
  );
}
