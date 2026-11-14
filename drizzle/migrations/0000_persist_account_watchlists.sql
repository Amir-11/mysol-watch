CREATE TABLE public.user_watchlists (
  user_id uuid PRIMARY KEY,
  mints text[] NOT NULL DEFAULT '{}',
  theses jsonb NOT NULL DEFAULT '{}',
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_watchlists TO authenticated;
GRANT ALL ON public.user_watchlists TO service_role;
ALTER TABLE public.user_watchlists ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own watchlist" ON public.user_watchlists FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "Create own watchlist" ON public.user_watchlists FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Update own watchlist" ON public.user_watchlists FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Delete own watchlist" ON public.user_watchlists FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);

CREATE FUNCTION public.mutate_watchlist(operation text, mint text, thesis jsonb DEFAULT NULL)
RETURNS SETOF public.user_watchlists
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to save your watchlist'; END IF;
  IF mint IS NULL OR mint !~ '^[1-9A-HJ-NP-Za-km-z]{32,44}$' THEN RAISE EXCEPTION 'Invalid Solana address'; END IF;
  IF operation = 'add' THEN
    RETURN QUERY UPDATE public.user_watchlists w SET mints = CASE WHEN mint = ANY(w.mints) THEN w.mints ELSE array_prepend(mint, w.mints) END, updated_at = now() WHERE w.user_id = auth.uid() RETURNING w.*;
  ELSIF operation = 'remove' THEN
    RETURN QUERY UPDATE public.user_watchlists w SET mints = array_remove(w.mints, mint), updated_at = now() WHERE w.user_id = auth.uid() RETURNING w.*;
  ELSIF operation = 'thesis' THEN
    IF thesis IS NULL OR jsonb_typeof(thesis) <> 'object' THEN RAISE EXCEPTION 'Invalid thesis'; END IF;
    RETURN QUERY UPDATE public.user_watchlists w SET theses = jsonb_set(w.theses, ARRAY[mint], thesis, true), updated_at = now() WHERE w.user_id = auth.uid() RETURNING w.*;
  ELSE
    RAISE EXCEPTION 'Invalid watchlist operation';
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.mutate_watchlist(text, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mutate_watchlist(text, text, jsonb) TO authenticated, service_role;