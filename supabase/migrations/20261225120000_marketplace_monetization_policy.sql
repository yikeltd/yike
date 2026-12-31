-- Marketplace monetisation policy: growth (10 free listings) → monetised (3 free + paid plans)
-- Centrally controlled, idempotent phase activation, authoritative DB capacity enforcement.

CREATE TABLE IF NOT EXISTS public.marketplace_monetization_policy (
  id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  phase TEXT NOT NULL DEFAULT 'growth'
    CHECK (phase IN ('growth', 'monetized')),
  growth_free_listing_cap INT NOT NULL DEFAULT 10
    CHECK (growth_free_listing_cap > 0),
  monetized_free_listing_cap INT NOT NULL DEFAULT 3
    CHECK (monetized_free_listing_cap > 0),
  threshold_paid_sellers INT NOT NULL DEFAULT 1000
    CHECK (threshold_paid_sellers > 0),
  threshold_active_listings INT NOT NULL DEFAULT 5000
    CHECK (threshold_active_listings > 0),
  activated_at TIMESTAMPTZ,
  activation_trigger TEXT
    CHECK (
      activation_trigger IS NULL
      OR activation_trigger IN ('paid_sellers', 'active_listings')
    ),
  activation_evidence JSONB,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.marketplace_monetization_policy (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

COMMENT ON TABLE public.marketplace_monetization_policy IS
  'Singleton marketplace monetisation phase and activation thresholds.';

ALTER TABLE public.marketplace_monetization_policy ENABLE ROW LEVEL SECURITY;

CREATE POLICY marketplace_monetization_policy_staff_read
  ON public.marketplace_monetization_policy
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('admin', 'super_admin')
    )
  );

CREATE POLICY marketplace_monetization_policy_service_role
  ON public.marketplace_monetization_policy
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- ---------------------------------------------------------------------------
-- Metrics helpers (active = pending|approved|flagged, not expired)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.yike_marketplace_active_listing_count()
RETURNS INT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COUNT(*)::INT
  FROM public.properties p
  WHERE p.status IN ('pending', 'approved', 'flagged')
    AND (p.expires_at IS NULL OR p.expires_at > NOW());
$$;

CREATE OR REPLACE FUNCTION public.yike_marketplace_paid_sellers_with_active_listings()
RETURNS INT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COUNT(DISTINCT us.user_id)::INT
  FROM public.user_subscriptions us
  INNER JOIN public.subscription_plans sp ON sp.id = us.plan_id
  WHERE us.status = 'active'
    AND (us.expires_at IS NULL OR us.expires_at > NOW())
    AND sp.plan_code NOT IN ('free')
    AND EXISTS (
      SELECT 1
      FROM public.properties pr
      WHERE pr.agent_id = us.user_id
        AND pr.status IN ('pending', 'approved', 'flagged')
        AND (pr.expires_at IS NULL OR pr.expires_at > NOW())
    );
$$;

-- Idempotent, serialized activation (FOR UPDATE on policy row)
CREATE OR REPLACE FUNCTION public.yike_marketplace_monetization_maybe_activate()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  pol RECORD;
  active_listings INT;
  paid_sellers INT;
BEGIN
  SELECT * INTO pol
  FROM public.marketplace_monetization_policy
  WHERE id = 1
  FOR UPDATE;

  IF pol.phase = 'monetized' THEN
    RETURN;
  END IF;

  active_listings := public.yike_marketplace_active_listing_count();
  paid_sellers := public.yike_marketplace_paid_sellers_with_active_listings();

  IF paid_sellers >= pol.threshold_paid_sellers THEN
    UPDATE public.marketplace_monetization_policy
    SET
      phase = 'monetized',
      activated_at = NOW(),
      activation_trigger = 'paid_sellers',
      activation_evidence = jsonb_build_object(
        'paid_sellers', paid_sellers,
        'active_listings', active_listings,
        'threshold_paid_sellers', pol.threshold_paid_sellers,
        'threshold_active_listings', pol.threshold_active_listings
      ),
      updated_at = NOW()
    WHERE id = 1 AND phase = 'growth';
    RETURN;
  END IF;

  IF active_listings >= pol.threshold_active_listings THEN
    UPDATE public.marketplace_monetization_policy
    SET
      phase = 'monetized',
      activated_at = NOW(),
      activation_trigger = 'active_listings',
      activation_evidence = jsonb_build_object(
        'paid_sellers', paid_sellers,
        'active_listings', active_listings,
        'threshold_paid_sellers', pol.threshold_paid_sellers,
        'threshold_active_listings', pol.threshold_active_listings
      ),
      updated_at = NOW()
    WHERE id = 1 AND phase = 'growth';
  END IF;
END;
$$;

-- App-layer parity: resolve numeric cap (NULL = unlimited for developer)
CREATE OR REPLACE FUNCTION public.yike_resolve_seller_listing_cap(p_agent_id UUID)
RETURNS INT
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  prof RECORD;
  pol RECORD;
  phase_free INT;
  has_paid BOOLEAN;
  plan_cap INT;
BEGIN
  SELECT * INTO pol FROM public.marketplace_monetization_policy WHERE id = 1;

  phase_free := CASE
    WHEN pol.phase = 'monetized' THEN pol.monetized_free_listing_cap
    ELSE pol.growth_free_listing_cap
  END;

  SELECT
  role, listing_limit, listing_limit_reason, subscription_plan_code
  INTO prof
  FROM public.profiles
  WHERE id = p_agent_id;

  IF prof IS NULL THEN
    RETURN phase_free;
  END IF;

  IF prof.subscription_plan_code = 'developer' THEN
    RETURN NULL;
  END IF;

  IF prof.listing_limit IS NOT NULL
     AND prof.listing_limit > 0
     AND (
       prof.listing_limit_reason IS NULL
       OR prof.listing_limit_reason NOT LIKE 'subscription:%'
     ) THEN
    RETURN prof.listing_limit;
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.user_subscriptions us
    INNER JOIN public.subscription_plans sp ON sp.id = us.plan_id
    WHERE us.user_id = p_agent_id
      AND us.status = 'active'
      AND (us.expires_at IS NULL OR us.expires_at > NOW())
      AND sp.plan_code NOT IN ('free')
  ) INTO has_paid;

  IF has_paid THEN
    IF prof.listing_limit IS NOT NULL AND prof.listing_limit > 0 THEN
      RETURN GREATEST(phase_free, prof.listing_limit);
    END IF;

    SELECT sp.active_listing_limit INTO plan_cap
    FROM public.user_subscriptions us
    INNER JOIN public.subscription_plans sp ON sp.id = us.plan_id
    WHERE us.user_id = p_agent_id
      AND us.status = 'active'
      AND (us.expires_at IS NULL OR us.expires_at > NOW())
      AND sp.plan_code NOT IN ('free')
    ORDER BY us.created_at DESC
    LIMIT 1;

    IF plan_cap IS NOT NULL AND plan_cap > 0 THEN
      RETURN GREATEST(phase_free, plan_cap);
    END IF;
  END IF;

  RETURN phase_free;
END;
$$;

-- Listing limit trigger: phase activation + authoritative cap
CREATE OR REPLACE FUNCTION public.check_agent_listing_limit()
RETURNS TRIGGER AS $$
DECLARE
  prof RECORD;
  active_count INT;
  cap INT;
  acct TEXT;
  becoming_active BOOLEAN;
  was_active BOOLEAN;
BEGIN
  becoming_active := NEW.status IN ('pending', 'approved', 'flagged')
    AND (NEW.expires_at IS NULL OR NEW.expires_at > NOW());

  IF TG_OP = 'UPDATE' THEN
    was_active := OLD.status IN ('pending', 'approved', 'flagged')
      AND (OLD.expires_at IS NULL OR OLD.expires_at > NOW());
    IF (OLD.agent_id = NEW.agent_id) AND (NOT becoming_active OR was_active) THEN
      RETURN NEW;
    END IF;
  END IF;

  IF NOT becoming_active THEN
    RETURN NEW;
  END IF;

  SELECT
    role, listing_limit, subscription_plan_code, profile_status, account_status,
    verification_required, is_banned
  INTO prof
  FROM public.profiles
  WHERE id = NEW.agent_id
  FOR UPDATE;

  IF prof IS NULL THEN
    RAISE EXCEPTION 'Agent profile not found';
  END IF;

  IF prof.is_banned THEN
    RAISE EXCEPTION 'Account restricted. Contact Yike support.';
  END IF;

  acct := COALESCE(prof.account_status, prof.profile_status::text, 'active');

  IF acct IN ('suspended', 'deleted') THEN
    RAISE EXCEPTION 'Account restricted. Contact Yike support.';
  END IF;

  IF acct IN ('on_hold', 'pending_verification')
     OR (prof.verification_required AND acct <> 'active') THEN
    RAISE EXCEPTION 'Your account is under review. Contact Yike to verify or restore posting.';
  END IF;

  IF prof.role IN ('admin', 'super_admin') THEN
    RETURN NEW;
  END IF;

  IF prof.subscription_plan_code = 'developer' THEN
    RETURN NEW;
  END IF;

  PERFORM public.yike_marketplace_monetization_maybe_activate();

  cap := public.yike_resolve_seller_listing_cap(NEW.agent_id);

  IF cap IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT COUNT(*)::INT INTO active_count
  FROM public.properties
  WHERE agent_id = NEW.agent_id
    AND status IN ('pending', 'approved', 'flagged')
    AND (expires_at IS NULL OR expires_at > NOW())
    AND (TG_OP = 'INSERT' OR id <> NEW.id);

  IF active_count >= cap THEN
    RAISE EXCEPTION 'Listing limit reached (%). Maximum % active listings allowed across all categories.', cap, cap;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

REVOKE ALL ON FUNCTION public.yike_marketplace_active_listing_count() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.yike_marketplace_paid_sellers_with_active_listings() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.yike_marketplace_monetization_maybe_activate() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.yike_resolve_seller_listing_cap(UUID) FROM PUBLIC, anon, authenticated;