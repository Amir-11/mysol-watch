import { pct } from "@/lib/format";
import { cn } from "@/lib/utils";

export function Change({ v, className }: { v?: number | null | undefined; className?: string }) {
  return (
    <span className={cn("num", v == null ? "text-muted-foreground" : v >= 0 ? "text-up" : "text-down", className)}>
      {pct(v)}
    </span>
  );
}
