Backend backup: Supabase SQL + Edge Function stubs

This folder contains a repository-style backup of the Supabase backend for this project. It includes:

- `db/schema.sql` — full CREATE TYPE and CREATE TABLE statements describing the database schema.
- `db/functions.sql` — Postgres helper functions and trigger functions used by RLS and business logic.
- `db/policies.sql` — Row-Level Security (RLS) policies for tables (CREATE POLICY statements + RLS enabling).
- `edge-functions/*` — placeholder source for Supabase Edge Functions (one folder per function), with `index.ts` stubs.

How to use:

1. Apply DB schema to your Supabase project (recommended on a staging DB first):

```powershell
# Replace the connection string and run the following commands to apply the SQL files:
powershell -Command "psql \"postgres://USER:PASSWORD@HOST:5432/DBNAME\" -f backend/db/schema.sql"
powershell -Command "psql \"postgres://USER:PASSWORD@HOST:5432/DBNAME\" -f backend/db/functions.sql"
powershell -Command "psql \"postgres://USER:PASSWORD@HOST:5432/DBNAME\" -f backend/db/policies.sql"
```

2. Deploy Edge Functions using the Supabase CLI or dashboard. The `edge-functions` folder contains stubs you can copy into your functions workspace.

Notes & cautions:
- Always run on a staging DB first. The SQL here includes RLS and SECURITY DEFINER functions that grant privileges — verify them before deploying to production.
- The stubs are minimal and intended as backups/starting points, not production-ready functions.

If you want, I can also create separate migration files (one per change) compatible with Supabase migrations.
