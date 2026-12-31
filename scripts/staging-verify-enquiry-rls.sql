-- Staging verification for listing enquiry buyer RLS (do NOT run on production without review).
-- Prerequisite: migration 20261226180000_listing_enquiry_buyer_access.sql applied on staging only.

-- 1) As buyer A (JWT), should see only rows where lead_user_id = A
--    SET request.jwt.claim.sub = '<buyer-a-uuid>';
--    SELECT id, seller_id, lead_user_id, lead_type FROM listing_leads WHERE lead_type = 'message';

-- 2) As seller S, should see only seller_id = S (existing policy listing_leads_seller_read)
--    SELECT id, lead_user_id FROM listing_leads;

-- 3) Cross-tenant negative: buyer B must get zero rows for buyer A lead ids
--    SELECT count(*) FROM listing_leads WHERE id = '<lead-owned-by-A>';  -- expect 0 for B

-- 4) Column exposure: confirm buyer policy does not grant UPDATE/INSERT
--    INSERT/UPDATE as buyer should fail with RLS.

-- 5) Service-role app path (outside SQL): GET /api/enquiries with buyer session
--    must return only that buyer's message leads even when accessVia=service_explicit_scope.