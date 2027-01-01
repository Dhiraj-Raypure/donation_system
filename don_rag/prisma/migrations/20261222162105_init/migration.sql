-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'STAFF', 'VIEWER');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'CHEQUE', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "ReceiptStatus" AS ENUM ('ISSUED', 'VOIDED');

-- CreateEnum
CREATE TYPE "MasterKind" AS ENUM ('BRANCH', 'CITY', 'STATE', 'DONATION_TYPE', 'DONATION_UTILISATION', 'DONATION_REASON', 'DONATION_FORM', 'SWEET_ITEM', 'FOOD_GOODS_ITEM');

-- CreateTable
CREATE TABLE "app_user" (
    "id" SERIAL NOT NULL,
    "username" TEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'VIEWER',
    "can_view_sensitive" BOOLEAN NOT NULL DEFAULT false,
    "can_export" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "must_change_password" BOOLEAN NOT NULL DEFAULT true,
    "failed_login_count" INTEGER NOT NULL DEFAULT 0,
    "locked_until" TIMESTAMPTZ(3),
    "last_login_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "app_user_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_log" (
    "id" SERIAL NOT NULL,
    "at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actor_id" INTEGER,
    "actor_name" TEXT,
    "action" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_id" TEXT,
    "changes" JSONB,
    "ip" TEXT,

    CONSTRAINT "audit_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app_setting" (
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "app_setting_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "master_value" (
    "id" SERIAL NOT NULL,
    "kind" "MasterKind" NOT NULL,
    "label" TEXT NOT NULL,
    "label_en" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "legacy_source" TEXT,
    "legacy_raw" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "master_value_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "donor" (
    "id" SERIAL NOT NULL,
    "first_name" TEXT NOT NULL,
    "middle_name" TEXT,
    "last_name" TEXT,
    "address" TEXT,
    "city_id" INTEGER,
    "state_id" INTEGER,
    "pincode" TEXT,
    "nimitta" TEXT,
    "search_text" TEXT NOT NULL DEFAULT '',
    "is_archived" BOOLEAN NOT NULL DEFAULT false,
    "merged_into_id" INTEGER,
    "legacy_donor_id" BIGINT,
    "legacy_fields" JSONB,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "created_by_id" INTEGER,
    "updated_by_id" INTEGER,

    CONSTRAINT "donor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "donor_private" (
    "donor_id" INTEGER NOT NULL,
    "phone" TEXT,
    "pan_encrypted" TEXT,
    "pan_last4" VARCHAR(4),
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "updated_by_id" INTEGER,

    CONSTRAINT "donor_private_pkey" PRIMARY KEY ("donor_id")
);

-- CreateTable
CREATE TABLE "donation" (
    "id" SERIAL NOT NULL,
    "status" "ReceiptStatus" NOT NULL DEFAULT 'ISSUED',
    "receipt_number" TEXT NOT NULL,
    "receipt_date" DATE NOT NULL,
    "accounting_date" DATE,
    "donor_id" INTEGER NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "payment_method" "PaymentMethod" NOT NULL,
    "payment_reference" TEXT,
    "branch_id" INTEGER,
    "donation_type_id" INTEGER,
    "utilisation_id" INTEGER,
    "reason_id" INTEGER,
    "donation_form_id" INTEGER,
    "sweet_item_id" INTEGER,
    "food_goods_item_id" INTEGER,
    "utilisation_date" DATE,
    "tithi_text" TEXT,
    "tithi_parts" JSONB,
    "remarks" TEXT,
    "voided_at" TIMESTAMPTZ(3),
    "voided_by_id" INTEGER,
    "void_reason" TEXT,
    "legacy_receipt_id" BIGINT,
    "legacy_fields" JSONB,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "created_by_id" INTEGER,
    "updated_by_id" INTEGER,

    CONSTRAINT "donation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "material_donation" (
    "id" SERIAL NOT NULL,
    "status" "ReceiptStatus" NOT NULL DEFAULT 'ISSUED',
    "receipt_number" TEXT NOT NULL,
    "receipt_date" DATE NOT NULL,
    "donor_id" INTEGER NOT NULL,
    "amount" DECIMAL(14,2),
    "note" TEXT,
    "remarks" TEXT,
    "voided_at" TIMESTAMPTZ(3),
    "voided_by_id" INTEGER,
    "void_reason" TEXT,
    "legacy_vastu_id" BIGINT,
    "legacy_fields" JSONB,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "created_by_id" INTEGER,
    "updated_by_id" INTEGER,

    CONSTRAINT "material_donation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "material_donation_item" (
    "id" SERIAL NOT NULL,
    "material_donation_id" INTEGER NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "material_donation_item_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "media_asset" (
    "id" SERIAL NOT NULL,
    "storage_key" TEXT NOT NULL,
    "original_name" TEXT NOT NULL,
    "mime_type" TEXT,
    "size_bytes" BIGINT,
    "sha256" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by_id" INTEGER,

    CONSTRAINT "media_asset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "photo_catalog_entry" (
    "id" SERIAL NOT NULL,
    "photo_no" TEXT NOT NULL,
    "photo_type" TEXT NOT NULL,
    "use_date" DATE,
    "tithi_text" TEXT,
    "remarks" TEXT,
    "name" TEXT,
    "media_asset_id" INTEGER,
    "legacy_photo_id" BIGINT,
    "legacy_fields" JSONB,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "created_by_id" INTEGER,

    CONSTRAINT "photo_catalog_entry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "app_user_username_key" ON "app_user"("username");

-- CreateIndex
CREATE INDEX "audit_log_entity_type_entity_id_idx" ON "audit_log"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "audit_log_at_idx" ON "audit_log"("at");

-- CreateIndex
CREATE INDEX "audit_log_actor_id_idx" ON "audit_log"("actor_id");

-- CreateIndex
CREATE INDEX "master_value_kind_is_active_sort_order_idx" ON "master_value"("kind", "is_active", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "master_value_kind_label_key" ON "master_value"("kind", "label");

-- CreateIndex
CREATE UNIQUE INDEX "donor_legacy_donor_id_key" ON "donor"("legacy_donor_id");

-- CreateIndex
CREATE INDEX "donor_last_name_first_name_idx" ON "donor"("last_name", "first_name");

-- CreateIndex
CREATE INDEX "donor_search_text_idx" ON "donor"("search_text");

-- CreateIndex
CREATE INDEX "donor_is_archived_idx" ON "donor"("is_archived");

-- CreateIndex
CREATE INDEX "donor_pincode_idx" ON "donor"("pincode");

-- CreateIndex
CREATE UNIQUE INDEX "donation_legacy_receipt_id_key" ON "donation"("legacy_receipt_id");

-- CreateIndex
CREATE INDEX "donation_receipt_number_idx" ON "donation"("receipt_number");

-- CreateIndex
CREATE INDEX "donation_receipt_date_idx" ON "donation"("receipt_date");

-- CreateIndex
CREATE INDEX "donation_accounting_date_idx" ON "donation"("accounting_date");

-- CreateIndex
CREATE INDEX "donation_donor_id_idx" ON "donation"("donor_id");

-- CreateIndex
CREATE INDEX "donation_branch_id_receipt_date_idx" ON "donation"("branch_id", "receipt_date");

-- CreateIndex
CREATE INDEX "donation_status_idx" ON "donation"("status");

-- CreateIndex
CREATE INDEX "donation_tithi_text_idx" ON "donation"("tithi_text");

-- CreateIndex
CREATE UNIQUE INDEX "material_donation_legacy_vastu_id_key" ON "material_donation"("legacy_vastu_id");

-- CreateIndex
CREATE INDEX "material_donation_receipt_number_idx" ON "material_donation"("receipt_number");

-- CreateIndex
CREATE INDEX "material_donation_receipt_date_idx" ON "material_donation"("receipt_date");

-- CreateIndex
CREATE INDEX "material_donation_donor_id_idx" ON "material_donation"("donor_id");

-- CreateIndex
CREATE INDEX "material_donation_item_material_donation_id_idx" ON "material_donation_item"("material_donation_id");

-- CreateIndex
CREATE UNIQUE INDEX "media_asset_storage_key_key" ON "media_asset"("storage_key");

-- CreateIndex
CREATE UNIQUE INDEX "photo_catalog_entry_photo_no_key" ON "photo_catalog_entry"("photo_no");

-- CreateIndex
CREATE UNIQUE INDEX "photo_catalog_entry_legacy_photo_id_key" ON "photo_catalog_entry"("legacy_photo_id");

-- CreateIndex
CREATE INDEX "photo_catalog_entry_name_idx" ON "photo_catalog_entry"("name");

-- CreateIndex
CREATE INDEX "photo_catalog_entry_use_date_idx" ON "photo_catalog_entry"("use_date");

-- AddForeignKey
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "app_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "donor" ADD CONSTRAINT "donor_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "master_value"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "donor" ADD CONSTRAINT "donor_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "master_value"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "donor" ADD CONSTRAINT "donor_merged_into_id_fkey" FOREIGN KEY ("merged_into_id") REFERENCES "donor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "donor_private" ADD CONSTRAINT "donor_private_donor_id_fkey" FOREIGN KEY ("donor_id") REFERENCES "donor"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "donation" ADD CONSTRAINT "donation_donor_id_fkey" FOREIGN KEY ("donor_id") REFERENCES "donor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "donation" ADD CONSTRAINT "donation_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "master_value"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "donation" ADD CONSTRAINT "donation_donation_type_id_fkey" FOREIGN KEY ("donation_type_id") REFERENCES "master_value"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "donation" ADD CONSTRAINT "donation_utilisation_id_fkey" FOREIGN KEY ("utilisation_id") REFERENCES "master_value"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "donation" ADD CONSTRAINT "donation_reason_id_fkey" FOREIGN KEY ("reason_id") REFERENCES "master_value"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "donation" ADD CONSTRAINT "donation_donation_form_id_fkey" FOREIGN KEY ("donation_form_id") REFERENCES "master_value"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "donation" ADD CONSTRAINT "donation_sweet_item_id_fkey" FOREIGN KEY ("sweet_item_id") REFERENCES "master_value"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "donation" ADD CONSTRAINT "donation_food_goods_item_id_fkey" FOREIGN KEY ("food_goods_item_id") REFERENCES "master_value"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "material_donation" ADD CONSTRAINT "material_donation_donor_id_fkey" FOREIGN KEY ("donor_id") REFERENCES "donor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "material_donation_item" ADD CONSTRAINT "material_donation_item_material_donation_id_fkey" FOREIGN KEY ("material_donation_id") REFERENCES "material_donation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "photo_catalog_entry" ADD CONSTRAINT "photo_catalog_entry_media_asset_id_fkey" FOREIGN KEY ("media_asset_id") REFERENCES "media_asset"("id") ON DELETE SET NULL ON UPDATE CASCADE;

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
