export function usd(n?: number | null, compact = true) {
  if (n == null || !isFinite(n)) return "—";
  if (compact && Math.abs(n) >= 1000)
    return "$" + Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 2 }).format(n);
  return "$" + n.toLocaleString("en", { maximumFractionDigits: 2 });
}
export function num(n?: number | null) {
  if (n == null || !isFinite(n)) return "—";
  return Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 2 }).format(n);
}
/** Price with subscript-zero notation for tiny memecoin prices, e.g. $0.0₅2848 */
export function price(p?: string | number | null) {
  const n = Number(p);
  if (!p || !isFinite(n)) return "—";
  if (n >= 1) return "$" + n.toLocaleString("en", { maximumFractionDigits: 4 });
  if (n >= 0.001) return "$" + n.toPrecision(4);
  const s = n.toFixed(20).split(".")[1] ?? "";
  const zeros = s.match(/^0*/)![0].length;
  const sub = String(zeros).split("").map((d) => "₀₁₂₃₄₅₆₇₈₉"[+d]).join("");
  return `$0.0${sub}${s.slice(zeros, zeros + 4)}`;
}
export function pct(n?: number | null) {
  if (n == null || !isFinite(n)) return "—";
  return (n > 0 ? "+" : "") + n.toFixed(Math.abs(n) >= 100 ? 0 : 2) + "%";
}
export function ago(ts?: number | string | null) {
  if (!ts) return "—";
  const s = Math.max(0, (Date.now() - new Date(ts).getTime()) / 1000);
  if (s < 60) return Math.floor(s) + "s";
  if (s < 3600) return Math.floor(s / 60) + "m";
  if (s < 86400) return Math.floor(s / 3600) + "h";
  if (s < 86400 * 365) return Math.floor(s / 86400) + "d";
  return (s / 86400 / 365).toFixed(1) + "y";
}
export const short = (a?: string | null) => (a ? `${a.slice(0, 4)}…${a.slice(-4)}` : "—");
