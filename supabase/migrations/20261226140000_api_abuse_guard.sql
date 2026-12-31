-- Shared rate-limit / abuse guard events (multi-instance safe). Apply on staging first.

CREATE TABLE IF NOT EXISTS public.api_abuse_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bucket_key TEXT NOT NULL,
  action_type TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS api_abuse_events_bucket_action_idx
  ON public.api_abuse_events (bucket_key, action_type, created_at DESC);

ALTER TABLE public.api_abuse_events ENABLE ROW LEVEL SECURITY;

-- Service role only (no client policies)
COMMENT ON TABLE public.api_abuse_events IS 'Server-side abuse guard counters; written only via service role.';