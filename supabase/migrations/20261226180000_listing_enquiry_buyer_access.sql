-- Buyer read access for message enquiries they submitted (seller policies unchanged).

CREATE POLICY listing_leads_buyer_read
  ON public.listing_leads
  FOR SELECT
  TO authenticated
  USING (lead_user_id = auth.uid());

COMMENT ON POLICY listing_leads_buyer_read ON public.listing_leads IS
  'Buyers can read listing_leads rows where they are lead_user_id (message enquiries).';