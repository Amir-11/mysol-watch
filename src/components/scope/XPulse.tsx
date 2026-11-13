import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Heart, Loader2, MessageCircle, Repeat2, Search } from "lucide-react";
import { motion } from "motion/react";
import { getXFeed } from "@/lib/market.functions";
import { ago, num } from "@/lib/format";

const XLogo = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden><path d="M18.9 2H22l-7.6 8.7L23 22h-6.8l-5.3-6.9L4.8 22H1.7l8.1-9.3L1 2h7l4.8 6.3L18.9 2Zm-1.2 18h1.9L7.4 3.9H5.4L17.7 20Z" /></svg>
);

export function XPulse({ mint, symbol, handle }: { mint: string; symbol: string; handle?: string }) {
  const fn = useServerFn(getXFeed);
  const q = useQuery({ queryKey: ["x", mint], queryFn: () => fn({ data: { mint, symbol } }), staleTime: 5 * 60_000, refetchInterval: 5 * 60_000 });
  const links = [
    { l: "CA on X", u: `https://x.com/search?q=${encodeURIComponent(mint)}&f=live` },
    { l: `$${symbol}`, u: `https://x.com/search?q=${encodeURIComponent("$" + symbol)}&f=live` },
    { l: `#${symbol}`, u: `https://x.com/search?q=${encodeURIComponent("#" + symbol)}&f=live` },
    ...(handle ? [{ l: `@${handle}`, u: `https://x.com/${handle}` }] : []),
  ];
  const d = q.data;

  return (
    <div className="glass neon-border rounded-3xl p-5">
      <div className="mb-3 flex items-center gap-2">
        <XLogo className="h-4 w-4" />
        <h3 className="font-display text-sm font-semibold">X pulse</h3>
        {q.isFetching && <Loader2 className="ml-auto h-3.5 w-3.5 animate-spin text-primary" />}
      </div>
      <div className="flex flex-wrap gap-2">
        {links.map((x) => (
          <a key={x.l} href={x.u} target="_blank" rel="noreferrer" className="flex items-center gap-1 rounded-full border border-border bg-muted px-3 py-1 text-xs transition hover:border-primary hover:text-primary">
            <Search className="h-3 w-3" />{x.l}
          </a>
        ))}
      </div>
      {d?.topics.length ? (
        <div className="mt-4">
          <div className="mb-2 text-[10px] uppercase tracking-wider text-muted-foreground">Trending topics in posts</div>
          <div className="flex flex-wrap gap-1.5">
            {d.topics.map((t) => (
              <a key={t.tag} href={`https://x.com/search?q=${encodeURIComponent(t.tag)}&f=live`} target="_blank" rel="noreferrer" className="num rounded-md bg-accent px-2 py-0.5 text-[11px] text-primary hover:brightness-125">{t.tag} <span className="text-muted-foreground">{t.count}</span></a>
            ))}
          </div>
        </div>
      ) : null}
      <div className="mt-4 space-y-2">
        {d && !d.configured && <p className="text-xs text-muted-foreground">Live posts appear here once an X account is connected. Use the searches above meanwhile.</p>}
        {d?.error && <p className="text-xs text-warn">Couldn't load posts from X ({d.error}).</p>}
        {d?.configured && !d.error && !d.posts.length && <p className="text-xs text-muted-foreground">No posts in the last 7 days.</p>}
        {d?.posts.slice(0, 8).map((p, i) => (
          <motion.a key={p.id} href={`https://x.com/${p.author}/status/${p.id}`} target="_blank" rel="noreferrer"
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            className="block rounded-2xl border border-border bg-background/30 p-3 transition hover:border-primary/50">
            <div className="flex items-center gap-2 text-xs">
              {p.avatar && <img src={p.avatar} alt="" className="h-5 w-5 rounded-full" />}
              <b className="truncate">{p.name}</b><span className="truncate text-muted-foreground">@{p.author}</span>
              <span className="num ml-auto text-muted-foreground">{ago(p.at)}</span>
            </div>
            <p className="mt-1.5 line-clamp-3 text-xs text-foreground/85">{p.text}</p>
            <div className="num mt-1.5 flex gap-4 text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1"><MessageCircle className="h-3 w-3" />{num(p.replies)}</span>
              <span className="flex items-center gap-1"><Repeat2 className="h-3 w-3" />{num(p.reposts)}</span>
              <span className="flex items-center gap-1"><Heart className="h-3 w-3" />{num(p.likes)}</span>
            </div>
          </motion.a>
        ))}
      </div>
    </div>
  );
}
