# HRMS repository instructions

- Work from the Git root reported by `git rev-parse --show-toplevel`. Check `git status --short --branch` before editing and preserve existing changes.
- [`hrms-frontend/`](hrms-frontend/) is the Next.js application and the only Node package in this checkout. [`backend/`](backend/) contains Deno-based Supabase Edge Function handlers. The hosted Supabase project supplies Auth, Postgres, row-level security (RLS), and database RPCs. Database migrations and deployment configuration are outside this checkout.
- Keep changes scoped and preserve existing entry points and consumers. Trace runtime behavior from pages through hooks to the handler, table, or RPC. Use source and package scripts to resolve discrepancies with older documentation.
- Preserve server-side authorization, role and reporting scopes, attendance rules, request transitions, timestamp semantics, and data contracts unless the task explicitly changes them. Keep service-role credentials server-side. Use synthetic fixtures or designated test accounts and keep secrets and employee data out of logs, screenshots, and documentation.
- Read the nearest `AGENTS.md` before editing. For frontend work, start with [frontend instructions](hrms-frontend/AGENTS.md). Open [product context](docs/PRODUCT.md) when work touches a workflow, permission, or business rule, and [frontend architecture](docs/FRONTEND.md) when work touches navigation, shared UI, state, or integrations. Point agents that use a different instruction-file convention to these same files at session start.
- For modernization work, use the [UX audit](docs/UX-AUDIT.md), [blueprint](docs/MODERNIZATION-BLUEPRINT.md), and [implementation plan](docs/IMPLEMENTATION-PLAN.md). Check the [handoff](docs/PROGRESS.md) for verified local baseline and release gates.

## Development and verification

Run frontend commands from `hrms-frontend/` with the project's dependencies and a configured test Supabase project. The frontend clients require `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. The Edge Functions receive their environment separately.

| Command | Use |
| --- | --- |
| `npm run dev` | Start the development app |
| `npm run lint` | Run ESLint. Pass paths with `npm run lint -- <paths>` for a focused check. |
| `npm exec -- tsc --noEmit` | Run TypeScript checking with the installed compiler |
| `npm run build` | Verify the production build |
| `npm run start` | Serve a completed production build |

[`package.json`](hrms-frontend/package.json) defines no test script, and this application has no checked-in automated test suite or backend package runner. Verify affected workflows with designated test accounts. Use a test project or explicitly authorized fixtures for writes. Report any checks blocked by environment or existing failures. For Markdown-only work, verify links, claims, and the Git diff.


## Modernization scope

The active backend is hosted on Supabase. The local `backend/` directory contains reference implementations of the underlying Edge Function logic and is read-only for this frontend modernization.

All redesign and refactoring work must remain within `hrms-frontend/`, except for supporting documentation, agent configuration and approved development tooling.

