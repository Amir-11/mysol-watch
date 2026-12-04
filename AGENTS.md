<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Market data comes from free keyless APIs: DexScreener in the browser, RugCheck + GeckoTerminal via server functions in src/lib/market.functions.ts — avoids CORS and keys.
- Watchlists and theses persist in account-owned Cloud rows under RLS; localStorage is read only after hydration for one-time legacy import, never as the signed-in source of truth.
- Keep watchlist presentation in a callback-driven scope component; the page owns selection and persistence so add, select, and remove share one source of truth.
- Bubble previews load holder reports on demand using the shared security query cache; keep valuation and link selection in browser-safe helpers so financial rules can be tested independently.
- One root WatchlistProvider owns session, watchlist, theses and the auth subscription; atomic invoker-rights database mutations avoid overwriting concurrent coin edits.
- Favorite stars and bubble filtering use page-owned session state with browser-safe helpers; keep this presentation filter separate from saved account coins and reset it when the account changes.
