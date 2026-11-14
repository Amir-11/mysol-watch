import { useState } from "react";
import { Cloud, CloudCheck, Loader2, LogOut } from "lucide-react";
import { lovable } from "@/integrations/lovable/index";
import "@lovable.dev/cloud-auth-js/styles.css";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useSavedWatchlist } from "./WatchlistProvider";

export function AccountControl() {
  const { user, ready, saving, error, authOpen, setAuthOpen, signOut } = useSavedWatchlist();
  const [busy, setBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  async function signIn(provider: "google" | "lovable") {
    setBusy(true);
    setAuthError(null);
    try {
      const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
      if (result.error) setAuthError("Sign-in didn’t finish. Please try again.");
    } catch { setAuthError("Sign-in didn’t finish. Please try again."); }
    finally { setBusy(false); }
  }
  return <>
    {user ? <div className="flex items-center gap-2">
      <span role="status" title={user.email} className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
        {saving || !ready && !error ? <Loader2 className="h-4 w-4 animate-spin" /> : <CloudCheck className="h-4 w-4 text-primary" />}
        <span className="max-sm:sr-only">{error ? "Reconnect" : saving ? "Saving…" : ready ? "Saved online" : "Loading…"}</span>
      </span>
      <Button variant="ghost" size="icon" aria-label="Sign out" title="Sign out" onClick={() => void signOut()} disabled={saving} className="h-8 w-8"><LogOut /></Button>
    </div> : <Button variant="outline" size="sm" onClick={() => setAuthOpen(true)}><Cloud /><span className="max-sm:hidden">Sign in to save</span><span className="sm:hidden">Sign in</span></Button>}
    <Dialog open={authOpen} onOpenChange={setAuthOpen}>
      <DialogContent className="max-w-[min(390px,calc(100vw-32px))] rounded-lg">
        <DialogHeader>
          <Cloud className="mb-3 h-7 w-7 text-primary" />
          <DialogTitle className="font-display">Save your Digdeepit watchlist</DialogTitle>
          <DialogDescription>Keep your coins and theses, even after clearing browser data. Your watchlist is private to your account.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <Button className="google-auth-button h-10 w-full gap-2.5 px-3" disabled={busy} onClick={() => void signIn("google")}>
            <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="!h-[18px] !w-[18px]"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>Continue with Google
          </Button>
          <Button className="lovable-auth-button !h-10 !w-full" disabled={busy} onClick={() => void signIn("lovable")}>Continue with Lovable</Button>
        </div>
        {(authError || error) && <p role="alert" className="text-xs text-down">{authError || error}</p>}
      </DialogContent>
    </Dialog>
  </>;
}