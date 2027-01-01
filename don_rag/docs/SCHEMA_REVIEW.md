# Schema v2 — review of ChatGPT's design + what I changed

Status: `prisma/schema.prisma` is **valid** (Prisma 6.19 validator). The initial migration is checked in and applied to the local `donation_admin_dev` database. Demo data is fake; no legacy data has been imported. The trigram GIN index is represented in the Prisma schema so later migrations preserve it.
Not verified: `donation_app_schema.sql` was **not uploaded** (only the two `.md` files), so I reviewed the *design* and wrote the Prisma schema from it; I did not review ChatGPT's DDL.

## Verdict on the ChatGPT design

Good foundation. Kept as-is: new app schema separate from legacy data · surrogate IDs + `legacy_*_id` · `numeric` money · **no unique receipt number** · phone/PAN in a separate table · files outside PostgreSQL · receipts voided, never deleted · donors archived, not deleted · payment method `UNKNOWN` for imported rows · `legacy_fields` JSON to keep raw old values · no guessed `use1`–`use5` mapping · server-side permission checks · restricted DB user.

Too heavy for the first release (30+ tables). I cut it to **11**.

## What I changed, and why

| # | Change | Reason |
|---|---|---|
| 1 | Removed `auth_accounts`, `auth_sessions`, `auth_verification_tokens` | Credentials login with JWT sessions doesn't use them. |
| 2 | Removed `roles`, `permissions`, `role_permissions`; roles are a code enum + permission map, plus per-user flags `can_view_sensitive`, `can_export` | Three fixed roles; DB-driven RBAC adds seeding/bugs for no gain here. |
| 3 | Merged 10 master tables (branches, cities, states, occasions, 6 receipt dropdowns) into one `master_value` with a `kind` | The old software has a single "Add and Delete Master" screen. One CRUD UI, one import path. |
| 4 | **Dropped the separate `occasions` master.** One `DONATION_REASON` (कारण) kind; `donor.nimitta` is plain donor-level text | Evidence suggests ChatGPT's "occasion" and "reason" are the same lookup (see below). The receipt screen's निमित्त box is a greyed donor-level display, not a lookup. **Inference, verify.** |
| 5 | `Int` IDs instead of `BigInt` (legacy ids stay `BigInt`) | ~12k receipts; avoids BigInt→string handling in every API. |
| 6 | No `DRAFT` receipt state (only `ISSUED` / `VOIDED`) | The old software just saves; drafts would confuse the office. |
| 7 | Dropped `receipt_documents`, 3 media link tables, `legacy_import_*`, `system_settings` (→ tiny `app_setting`) | PDFs can be generated on demand; no file↔record relationships are proven; legacy ids on each row already give traceability; migration scripts stay outside the app. |
| 8 | Tithi = `tithi_text` + `tithi_parts` (JSON array of the dropdown picks) | Old screen has 4 dropdowns but the legacy DB has one text column. |
| 9 | **Added:** PAN encrypted by the app (`pan_encrypted` + `pan_last4`) | PAN is a government ID; plain text in a DB is avoidable risk. |
| 10 | **Added:** login lockout fields, `must_change_password` | Basic brute-force protection for a LAN app. |
| 11 | **Added:** `donor.search_text` + trigram index; `merged_into_id` (reserved); `last_name` optional | Fast Marathi/English search; merge rules pending; trusts/institutions as donors. |
| 12 | **Added:** `prisma/manual_constraints.sql` (CHECKs, one-default-per-kind index, trigram) | Prisma can't express these; they are the DB-level safety net. |
| 13 | **Added (my idea, droppable):** optional `donation.payment_reference` | A cheque with no cheque number is weak accounting; the old software had no such field. |
| 14 | Audit log stores old/new values for non-sensitive fields only; phone/PAN/passwords recorded as "changed" | You want "who changed the amount from X to Y" without leaking PII. |

## Environments

Same schema name `donation_app` in two databases, one Prisma migration history:
- `donation_admin_dev`: fake seed data only (seed refuses anything else).
- `donation_migration_test`: holds `legacy_staging`, `legacy_typed_candidate` and a fresh `donation_app`. The later migration is plain SQL `INSERT … SELECT` from legacy schemas into `donation_app`.
- App DB user: access to `donation_app` only. Never to the legacy schemas.

## How the old data will fit (migration, later)

| Legacy | New |
|---|---|
| `donardetails` | `donor` + `donor_private` (phone, PAN encrypted); raw `photo`, `rmk`, `nimita` kept in `legacy_fields` |
| `maintable` | `donation`; raw `use1`–`use5`, `nimitakaran`, `shakha`, `tithi`, `usedate1`, `accdate`, `rmk` kept in `legacy_fields`; `payment_method = UNKNOWN` |
| lookup tables | `master_value` rows (`legacy_source`, `legacy_raw`) |
| `vastu` | `material_donation` + `material_donation_item` (one item per non-empty old category column) |
| `photo` | `photo_catalog_entry` |

**Hints for the lookup→dropdown mapping (from row counts vs. what is on screen; not proven):**
`use1` (14 rows) ↔ देणगी प्रकार (14 items) · `use2` (5) ↔ देणगी विनियोग (4 + "—") · `nimitakaran` (48) ↔ कारण (~47) · `shakha` (8) ↔ शाखा.
Still open: `use3` (273), `use4` (12), `use5` (86) ↔ मिष्टान्न, अन्नपदार्थ किंवा वस्तू, देणगी स्वरूप. Because dropdowns are generic masters and raw values are kept, this can be decided at migration time without changing the schema.

## Unresolved (clearly marked in the schema as UNRESOLVED / ASSUMPTION)

1. Receipt-number rule for new receipts (until decided the clerk types it; no uniqueness).
2. Meaning of the tithi dropdowns 3 and 4 (need a screenshot of them).
3. Whether staff may see masked phone; whether `address` is sensitive; PAN retention.
4. Currency/unit (setting `currency_code`, default INR assumed) and what `vastu.amount` means.
5. `use3`/`use4`/`use5` mapping; meaning of donor `nimita`; `usedate1` ↔ विनियोग दिनांक (probable).
6. Purpose of the Photo module and the ~50 GB of files (no schema for file links until proven).
7. Donor merge rules; final audit-log requirements; report layouts; receipt PDF.
8. Legacy-font Marathi text (e.g. branch name) needs a verified conversion before it can show correctly in the new UI.

## Migration state and next milestone

The checked-in `prisma/migrations/*_init/migration.sql` already contains the initial tables and manual constraints. A fresh local database uses `npx prisma migrate dev`, followed by `npm run db:seed` for fake development data. The demo seed must not be used on a real database.

The next major milestone is importing legacy records into `donation_migration_test`. The project does not yet contain the legacy DDL or a data dump. Before writing that import, provide the source schema/data and resolve the lookup mapping, tithi fields, `vastu.amount` meaning, and legacy-font Marathi conversion noted above. Preserve the raw legacy values during the first import so mappings can be corrected without losing source data.
