-- Public marketplace discovery (apply in staging before production)
-- Supports discoverable approved property/vehicle feeds without full-table scans.

CREATE INDEX IF NOT EXISTS properties_public_discovery_idx
  ON properties (created_at DESC)
  WHERE status = 'approved'
    AND expires_at > NOW()
    AND (availability_status IS NULL OR availability_status = 'available')
    AND (asset_type IS NULL OR asset_type IN ('PROPERTY', 'VEHICLE'));

CREATE INDEX IF NOT EXISTS properties_student_hub_idx
  ON properties (created_at DESC)
  WHERE status = 'approved'
    AND property_type IN ('hostel', 'student_lodge', 'shared_apt', 'room');

CREATE INDEX IF NOT EXISTS properties_affordable_rent_idx
  ON properties (price, created_at DESC)
  WHERE status = 'approved'
    AND listing_type = 'rent'
    AND price <= 800000;