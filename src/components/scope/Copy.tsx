import { Check, Copy as CopyIcon } from "lucide-react";
import { useState } from "react";

export function Copy({ text, label }: { text: string; label?: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); navigator.clipboard.writeText(text); setOk(true); setTimeout(() => setOk(false), 1200); }}
      className="inline-flex items-center gap-1 rounded px-1 text-muted-foreground transition-colors hover:text-foreground"
      aria-label="Copy address"
    >
      {label && <span className="num text-xs">{label}</span>}
      {ok ? <Check className="h-3 w-3 text-up" /> : <CopyIcon className="h-3 w-3" />}
    </button>
  );
}
