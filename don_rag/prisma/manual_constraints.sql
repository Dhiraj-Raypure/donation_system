-- Things Prisma cannot express. After `prisma migrate dev --create-only --name init`,
-- paste this file's contents at the END of the generated migration.sql, review, then apply.
-- (Tables are unqualified: they land in the schema chosen by DATABASE_URL ?schema=donation_app.)

-- Fuzzy / partial Marathi + English name search
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX donor_search_text_trgm ON donor USING gin (search_text gin_trgm_ops);

-- Data-integrity guards
ALTER TABLE donation
  ADD CONSTRAINT donation_amount_positive CHECK (amount > 0),
  ADD CONSTRAINT donation_receipt_number_nonblank CHECK (btrim(receipt_number) <> ''),
  ADD CONSTRAINT donation_void_consistent CHECK ((status = 'VOIDED') = (voided_at IS NOT NULL));

ALTER TABLE material_donation
  ADD CONSTRAINT material_amount_nonneg CHECK (amount IS NULL OR amount >= 0),
  ADD CONSTRAINT material_receipt_number_nonblank CHECK (btrim(receipt_number) <> ''),
  ADD CONSTRAINT material_void_consistent CHECK ((status = 'VOIDED') = (voided_at IS NOT NULL));

ALTER TABLE donor
  ADD CONSTRAINT donor_not_merged_into_self CHECK (merged_into_id IS NULL OR merged_into_id <> id),
  ADD CONSTRAINT donor_first_name_nonblank CHECK (btrim(first_name) <> '');

ALTER TABLE master_value
  ADD CONSTRAINT master_label_nonblank CHECK (btrim(label) <> '');

-- At most one default value per master kind
CREATE UNIQUE INDEX master_value_one_default_per_kind ON master_value (kind) WHERE is_default;

-- NOTE: no unique constraint on receipt_number — by design (legacy duplicates, rule pending).
-- NOTE: the app DB user should get SELECT/INSERT/UPDATE on these tables only (no DROP/DDL,
-- no access to legacy_staging / legacy_typed_candidate). Migrations use a separate admin user.
