-- Scheduled + lifecycle monetisation reconcile; SQL resolver parity with app layer.

CREATE OR REPLACE FUNCTION public.yike_marketplace_monetization_reconcile()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.yike_marketplace_monetization_maybe_activate();
END;
$$;

REVOKE ALL ON FUNCTION public.yike_marketplace_monetization_reconcile() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.yike_marketplace_monetization_reconcile() TO service_role;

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
  plan_code TEXT;
BEGIN
  SELECT * INTO pol FROM public.marketplace_monetization_policy WHERE id = 1;

  IF pol IS NULL THEN
    RAISE EXCEPTION 'marketplace_monetization_policy row missing';
  END IF;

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

  IF prof.role IN ('admin', 'super_admin') THEN
    RETURN NULL;
  END IF;

  IF prof.subscription_plan_code = 'developer' THEN
    RETURN NULL;
  END IF;

  SELECT sp.plan_code INTO plan_code
  FROM public.user_subscriptions us
  INNER JOIN public.subscription_plans sp ON sp.id = us.plan_id
  WHERE us.user_id = p_agent_id
    AND us.status = 'active'
    AND (us.expires_at IS NULL OR us.expires_at > NOW())
    AND sp.plan_code NOT IN ('free')
  ORDER BY us.created_at DESC
  LIMIT 1;

  IF plan_code = 'developer' THEN
    RETURN NULL;
  END IF;

  IF prof.listing_limit IS NOT NULL
     AND prof.listing_limit > 0
     AND prof.listing_limit_reason IS NOT NULL
     AND prof.listing_limit_reason NOT LIKE 'subscription:%' THEN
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
    IF prof.listing_limit IS NOT NULL
       AND prof.listing_limit > 0
       AND prof.listing_limit_reason LIKE 'subscription:%' THEN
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

REVOKE ALL ON FUNCTION public.yike_resolve_seller_listing_cap(UUID) FROM PUBLIC, anon, authenticated;