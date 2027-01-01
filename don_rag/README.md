# Donation Admin

Admin website for the sanstha's donation records (replaces the old "Dengi Automation Software").
Next.js 15 + JavaScript + Prisma 6 + PostgreSQL + Auth.js. Marathi + English (Unicode).

**Status:** the local app and initial database migration have been tested. **No legacy data has been migrated yet** — that is the next major milestone, using the schema defined in `prisma/schema.prisma`. Read `docs/SCHEMA_REVIEW.md` for the open business questions and mapping work.

## What is built

- Login (username + password), lockout after 5 wrong tries, forced password change on first login, 8-hour sessions
- Roles **Admin / Staff / Viewer**, enforced on the server (not only by hiding buttons); permissions in `src/lib/permissions.js`
- **Donors:** search, add, edit, archive. Phone and PAN live in a separate table, are **never loaded without `sensitive:view`**, PAN is encrypted (AES-256-GCM). Staff can write them but not read them back
- **Receipts (पावती):** donor search → entry form with all dropdowns from the old screen, ByCash/ByCheque, tithi, search/filter list, edit, **void with reason** (receipts are never deleted), CSV export (Admin or users with the export flag)
- **VastuRup (material gifts):** entry, list, view, void
- **Masters:** add / rename / deactivate / default for every dropdown (no deletion)
- **Users:** create, role, active, per-user "can see phone/PAN" and "can export", password reset (Admin)
- **Audit log:** who did what; sensitive values are never stored in it

## Not built (waiting for the office / later)

Receipt printing/PDF · reports · Photo module (purpose unknown) · donor merge · editing of material gifts (void and re-enter) · new-receipt numbering rule (the clerk types the number; not unique by design) · legacy data migration.

## Setup on a PC (Windows / Linux / Mac)

1. Install **Node.js 20 or 22 LTS** and **PostgreSQL**, or use a local PostgreSQL container.
2. Create an empty database named `donation_admin_dev` (pgAdmin or `CREATE DATABASE donation_admin_dev;`).
3. In this folder:
   ```bash
   npm install
   cp .env.example .env        # Windows: copy .env.example .env
   ```
   Edit `.env`: set the database password in `DATABASE_URL`, and generate two secrets
   (`npx auth secret` for `AUTH_SECRET`; `openssl rand -base64 32` for `PAN_ENCRYPTION_KEY`; on Windows you can also use Git Bash).
4. Apply the checked-in initial migration:
   ```bash
   npx prisma migrate dev
   ```
   `prisma/migrations/*_init/migration.sql` already includes the manual constraints. Do not create a second `init` migration or append `manual_constraints.sql` again.
5. Fake demo data + 3 demo users — **dev database only**. The seed prints fresh passwords each time it runs, so save the output:
   ```bash
   npm run db:seed
   ```
6. Start: `npm run dev` → http://localhost:3000

For a real (non-fake) installation create the first Admin instead of seeding:
`npm run create-admin -- myname "My Name"`, then add the real dropdown values on the **Masters** page (or via the later migration).

Application usernames and passwords are stored in the database, not in `.env`. `.env` contains the database URL and application secrets.

## Safety rules

- The app talks only to PostgreSQL, never to the old SQL Server files.
- Dev DB (`donation_admin_dev`, fake data) is separate from migration staging (`donation_migration_test`) and production. The seed refuses to run on anything not named `*_dev` on localhost.
- Never commit `.env`. Back up `PAN_ENCRYPTION_KEY` separately from the database.
- Serving from an office PC: set `AUTH_TRUST_HOST=true`, use `npm run build && npm start`, keep it on the LAN (do not expose it to the internet without HTTPS and review).
- Use a restricted PostgreSQL user for the app (rights on the `donation_app` schema only); use a separate admin user for migrations.
