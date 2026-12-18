# Completing HRMS Modernization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Finish the HRMS modernization roadmap through milestone 6, refine layouts across milestones 1–5 to remove large unused areas, and close every release check that can be completed without hosted test accounts.

**Architecture:** Keep the existing Next.js App Router, shared workspace shell, TanStack Query, Supabase clients, and hosted Edge Function contracts. Refine the existing personal/review screens and move remaining team, organization, and management work into role-guarded routes. Reuse existing feature components, make report failures explicit instead of rendering failed reads as real zeroes, and use screen space purposefully without filler content.

**Tech Stack:** Next.js App Router, React, strict TypeScript, Tailwind CSS 4, TanStack Query 5, Supabase JS/SSR, Vitest for pure data-helper tests.

**Spec:** `docs/MODERNIZATION-BLUEPRINT.md`, `docs/IMPLEMENTATION-PLAN.md`, `docs/PRODUCT.md`, and `docs/PROGRESS.md`.

## Global Constraints

- Keep changes within `hrms-frontend/`, except for supporting documentation and approved test tooling.
- Preserve server-side authorization, role and reporting scopes, attendance rules, request transitions, timestamp semantics, and data contracts unless the task explicitly changes them.
- Keep service-role credentials server-side.
- The hosted Supabase project supplies Auth, Postgres, row-level security (RLS), and database RPCs; database migrations and deployment configuration are outside this checkout.
- Keep existing route entry points functional and preserve form validation, mutation feedback, and loading, empty, error, pending, and disabled states.
- Avoid large unused panels and dead zones in active desktop and mobile layouts; retain purposeful spacing and never add decorative or placeholder content only to fill space.
- Do not treat unavailable summaries as successful zero-valued results; only successful responses may render zero.
- Use synthetic fixtures or designated test accounts and keep secrets and employee data out of logs, screenshots, and documentation.

## Review Focus

- **A summary request fails for one employee while others succeed:** retain successful rows, label the failed row unavailable, expose retry, and do not export incomplete values. Test successful zero separately from unavailable.
- **A report range is invalid, reversed, future-dated, or crosses a Pakistan-day boundary:** reject or normalize it explicitly and preserve inclusive PKT dates in URL and query payload. Test invalid bounds and the 19:00Z PKT day boundary.
- **A report is filtered or an employee detail is opened:** keep the same authorized scope and preserve filters on reload, Back, and return from detail. Verify with a designated Approver and Admin.
- **CSV contains quotes, commas, line breaks, or spreadsheet formula prefixes:** produce valid CSV and neutralize formula-like text without altering numeric values. Test each input class.
- **A workspace is opened at 320px or operated by keyboard:** keep actions reachable, focus visible and restored, and the scoped navigation usable. Manually check keyboard, 320px, 390px, desktop, and reduced motion.

---

## Existing Work and Execution Boundary

`docs/PROGRESS.md` records milestones 1 and 2 as verified and milestone 3 as implemented, with role-based browser verification still open. Preserve their behavior, routes, and data contracts, but refine the Today, History, Requests, Team Requests, and Organization Requests layouts to remove large unused areas. Re-run available static checks, but do not claim hosted permission, OAuth, or decision behavior is verified without designated accounts. Milestone 0's authenticated role matrix remains an external release gate when those accounts are unavailable.

### Task 1: Establish Focused Report Regression Tests

**Files:**
- Modify: `hrms-frontend/package.json`
- Modify: `hrms-frontend/package-lock.json`
- Create: `hrms-frontend/vitest.config.ts`
- Add dev dependencies: `vitest`, `jsdom`, and `@testing-library/react`

**Interfaces:**
- Consumes: the installed TypeScript and existing frontend package scripts.
- Produces: a `test` script using Vitest and a Node-environment test setup for pure reporting/date/CSV helpers.

- [ ] **Step 1: Add Vitest and a test script**

Add Vitest as a dev dependency and define `npm test` to run it once by default. Configure tests under the frontend root without changing Next.js compilation or the production build.

- [ ] **Step 2: Verify the harness**

Run: `npm test -- --passWithNoTests`
Expected: Vitest starts successfully with no test files yet; no application behavior is changed.

### Task 2: Refine Personal and Review Layouts

**Files:**
- Modify: `hrms-frontend/components/attendance/AttendanceToday.tsx`
- Modify: `hrms-frontend/components/attendance/PersonalHistory.tsx`
- Modify: `hrms-frontend/components/attendance/PersonalRequests.tsx`
- Modify: `hrms-frontend/components/review/ReviewQueue.tsx`
- Modify: `hrms-frontend/components/review/ReviewDetail.tsx`
- Modify: `hrms-frontend/components/review/ReviewEvidence.tsx`
- Modify: `hrms-frontend/components/workspace/ApplicationShell.tsx`
- Modify: `hrms-frontend/app/globals.css` only if a shared responsive layout token is needed
- Test: `hrms-frontend/components/review/ReviewQueue.test.tsx`

**Interfaces:**
- Consumes: the existing milestone 1–3 route, query, mutation, and role contracts.
- Produces: the same screens and behavior with responsive layouts that use available content width, remove empty split panes when no request is selected, and keep real empty/loading/error states compact and useful.

- [ ] **Step 1: Inspect screen states at desktop and mobile widths**

Review Today with empty, completed, and open sessions; History with filtered and empty results; Requests with none and several; and Review with no selection and a selected request. Record only synthetic fixtures. Identify unused areas caused by layout rather than missing data.

- [ ] **Step 2: Write `hidesEmptyDetailPaneUntilRequestSelection`**

Render `ReviewQueue` with an empty, successfully loaded queue and no `request` URL parameter. Assert the queue empty state is present and the “Select a request…” detail placeholder is absent.

- [ ] **Step 3: Run the test and verify failure**

Run: `npm test -- --run components/review/ReviewQueue.test.tsx`
Expected: FAIL because the current desktop layout renders the empty detail pane when no request is selected.

- [ ] **Step 4: Refine the layouts without changing behavior**

Use the full available content width where useful. Show the review queue full-width before selection and use a split view only when detail is open. Keep Today’s next action and evidence adjacent, keep report rows scannable, and collapse secondary detail on small screens. Preserve existing route, query, focus, and mutation behavior; do not add filler cards or fake counts.

- [ ] **Step 5: Verify the test and responsive states**

Run: `npm test -- --run components/review/ReviewQueue.test.tsx`
Expected: PASS with no detail placeholder when no request is selected.
Check 320px, 390px, tablet, and desktop widths; navigation and review selection with keyboard; focus return; loading, empty, error, and pending states; and reduced motion. Confirm there are no horizontal overflows or large blank detail panes.

### Task 3: Represent Team and Organization Summary Outcomes Honestly

**Files:**
- Create: `hrms-frontend/lib/reporting/summary-results.ts`
- Create/Test: `hrms-frontend/lib/reporting/reporting.test.ts`
- Modify: `hrms-frontend/hooks/useTeamSummary.ts`
- Modify: `hrms-frontend/hooks/useAllEmployeesSummary.ts`
- Modify: `hrms-frontend/components/organization/AttendanceReport.tsx`
- Test: `hrms-frontend/lib/reporting/reporting.test.ts`

**Interfaces:**
- Consumes: `TeamMemberSummary` and `EmployeeSummary` records from the existing hooks and existing aggregate-summary endpoint payloads.
- Produces: report rows with explicit `summaryState: 'available' | 'unavailable'`; unavailable metric fields are `null`, while successful zero remains `0`. Add a bounded-concurrency helper for per-employee summary requests and preserve input order.
- Define `AggregateSummaryResult` as `{ state: 'available'; data: AggregateSummaryResponse } | { state: 'unavailable'; message: string }`, using `AggregateSummaryResponse` from `types/api.ts`.
- Define `parseAggregateSummary(payload: unknown): AggregateSummaryResult` and `mapWithConcurrency<T, R>(items: readonly T[], limit: number, mapper: (item: T, index: number) => Promise<R>): Promise<R[]>` in `summary-results.ts`.

- [ ] **Step 1: Write `reportsSuccessfulZeroAsAvailable`, `reportsInvalidAggregateAsUnavailable`, and `mapWithConcurrencyRespectsLimitAndOrder` tests**

Assert that an all-zero successful aggregate has `summaryState: 'available'` and numeric zero values; a rejected or malformed aggregate has `summaryState: 'unavailable'` and null metrics; and active workers never exceed the configured limit while results retain input order.

- [ ] **Step 2: Run the tests and verify failure**

Run: `npm test -- --run lib/reporting/reporting.test.ts`
Expected: FAIL because the report result and bounded-concurrency helpers do not exist yet.

- [ ] **Step 3: Implement typed report result and concurrency helpers**

Implement the tested helpers in `lib/reporting/summary-results.ts`. Keep unavailable error copy safe and generic; do not include employee identifiers or raw server response bodies in logs or UI.

- [ ] **Step 4: Update team and organization summary hooks**

Use the shared helpers in both summary hooks. Scope query keys by viewer identity, date range, and employee set; preserve successful rows when another employee fails; expose each failed row's unavailable state; and ensure a missing session or failed employee read is not converted into a successful empty/zero summary.

- [ ] **Step 5: Update report consumers for nullable metrics**

Render unavailable values as “Unavailable” with a row-level retry affordance. Keep real zero values visible. Keep report-level errors distinct from successful empty results and show loaded-versus-unavailable coverage.

- [ ] **Step 6: Run focused tests and static checks**

Run: `npm test -- --run lib/reporting/reporting.test.ts`
Expected: PASS for success-zero, failure, invalid-payload, bounded concurrency, and stable ordering.

### Task 4: Create Team Attendance Workspace

**Files:**
- Create: `hrms-frontend/app/(workspace)/team/attendance/page.tsx`
- Create: `hrms-frontend/components/team/TeamAttendance.tsx`
- Create: `hrms-frontend/lib/reporting/date-range.ts`
- Modify: `hrms-frontend/components/workspace/ApplicationShell.tsx`
- Modify: `hrms-frontend/hooks/useTeamSummary.ts`
- Test: `hrms-frontend/lib/reporting/reporting.test.ts`

**Interfaces:**
- Consumes: `useTeamSummary(startDate, endDate)` and `TeamMemberSummary` with explicit availability state.
- Produces: guarded `/team/attendance` with URL-backed inclusive `from`/`to` and `employee=<id>` detail selection, local name/email search, and stable return navigation. Admins retain the existing relationship-scoped Team Attendance roster.
- Define `DateRange` as `{ from: string; to: string }`; implement `parseReportRange(params: URLSearchParams, today: string): DateRange | null` and `serializeReportRange(range: DateRange, employeeId?: number): string` in `date-range.ts`.

- [ ] **Step 1: Write `parsesInclusiveReportRangeInPkt`, `rejectsInvalidReportRange`, and `usesPktDayAtUtcBoundary` tests**

Assert that valid inclusive date strings round-trip unchanged, malformed/reversed/future ranges are rejected, and an instant at 19:00Z maps to the next PKT date regardless of the host timezone.

- [ ] **Step 2: Implement route range helpers**

Implement typed range parsing and serialization in `lib/reporting/date-range.ts`. Keep date-only strings distinct from JavaScript `Date` instants.

- [ ] **Step 3: Build the Team Attendance screen**

Move the current Approver team summary behavior into `components/team/TeamAttendance.tsx`. Keep the direct-report roster source, preserve worked/required/violation/compensatory values, provide explicit empty/loading/error/unavailable states, and use keyboard-operable detail links.

- [ ] **Step 4: Add the guarded route and workspace navigation**

Create `/team/attendance` behind the existing Approver gate, which admits Admins. Add the route to Team navigation for both roles. Store date range and selected employee ID in the URL; do not put search text, email, or other personal data in it.

- [ ] **Step 5: Verify team scope and navigation**

Run: `npm test -- --run lib/reporting/reporting.test.ts`
Expected: PASS for date parsing and PKT boundaries.
Manual check: designated Approver sees only direct reports; Admin sees only the existing attendance-enabled relationship roster; search, detail, reload, Back, and return preserve filters.

### Task 5: Create the Organization Attendance Report and Safe Export

**Files:**
- Create: `hrms-frontend/app/(workspace)/organization/reports/attendance/page.tsx`
- Create: `hrms-frontend/components/organization/AttendanceReport.tsx`
- Create: `hrms-frontend/lib/reporting/csv.ts`
- Modify: `hrms-frontend/components/organization/AttendanceReport.tsx`
- Modify: `hrms-frontend/components/workspace/ApplicationShell.tsx`
- Test: `hrms-frontend/lib/reporting/reporting.test.ts`

**Interfaces:**
- Consumes: `useAllEmployeesSummary(startDate, endDate)` and its explicit per-row availability state.
- Produces: Admin-only `/organization/reports/attendance`, with URL-backed date/team filters and `employee=<id>` detail selection, local name/email search, coverage disclosure, retry for failed rows, and export disabled while included rows are unavailable.
- Define `AttendanceExportRow` as `{ employee: string; team: string; workedHours: number | null; requiredHours: number | null; violationHours: number | null; leaveDays: number | null; summaryState: 'available' | 'unavailable' }`; implement `buildAttendanceCsv(rows: readonly AttendanceExportRow[]): string | null` in `csv.ts`, returning `null` when an included row is unavailable.

- [ ] **Step 1: Write `escapesCsvFields`, `neutralizesFormulaLikeText`, and `blocksExportWithUnavailableRows` tests**

Assert that comma, quote, CR/LF fields are validly escaped; text beginning with `=`, `+`, `-`, or `@` is neutralized while numeric values remain unchanged; and any unavailable included row prevents export.

- [ ] **Step 2: Implement safe CSV generation**

Implement a typed CSV helper in `lib/reporting/csv.ts`. Escape field delimiters and quotes, prefix formula-like text values safely, and leave typed numeric values unchanged.

- [ ] **Step 3: Build the report view**

Move the current organization summary into `AttendanceReport.tsx`. Replace browser-local default date calculations with PKT date-only range state; keep team, search, result coverage, loading/error/empty states, and employee detail. Do not show placeholder late/early/violation snapshot fields as policy totals.

- [ ] **Step 4: Implement export and report retry**

Apply the current filters consistently to table, detail, and export. Disable normal export until all included rows are available; allow retry of failed rows and retain successful results. Include scope and date range in export metadata.

- [ ] **Step 5: Add Admin route and navigation**

Create `/organization/reports/attendance`, guard it for Admin, and add it to Organization navigation. Preserve the existing direct RLS and summary endpoint data sources.

- [ ] **Step 6: Verify report and export behavior**

Run: `npm test -- --run lib/reporting/reporting.test.ts`
Expected: PASS for CSV escaping, formula-like text, numeric stability, and partial-result export blocking.
Manual check: Admin filters, employee detail, return navigation, unavailable-row retry, complete-result export, and role denial.

### Task 6: Move Live Operations and Organization Management into Direct Routes

**Files:**
- Create: `hrms-frontend/app/(workspace)/organization/live/page.tsx`
- Create: `hrms-frontend/app/(workspace)/organization/people/page.tsx`
- Create: route pages under `hrms-frontend/app/(workspace)/organization/settings/` for teams, job titles, policies, exception days, roles, role assignments, relationship types, and reporting relationships
- Create: `hrms-frontend/components/organization/OrganizationLive.tsx`
- Create: `hrms-frontend/components/organization/OrganizationSettingsPage.tsx`
- Modify: `hrms-frontend/components/workspace/ApplicationShell.tsx`
- Reuse: existing `components/admin/` feature components and mutation hooks

**Interfaces:**
- Consumes: existing management forms, query hooks, role guards, the live `ActivityTicker`, and `TeamTable`.
- Produces: Admin-only direct routes for `/organization/live`, `/organization/people`, `/organization/settings/teams`, `/organization/settings/job-titles`, `/organization/settings/policies`, `/organization/settings/exception-days`, `/organization/settings/roles`, `/organization/settings/role-assignments`, `/organization/settings/relationship-types`, and `/organization/settings/reporting-relationships`.

- [ ] **Step 1: Build the Live Operations route**

Compose existing Live Feed and team presence views under `/organization/live`. Label operational presence separately from policy-based report results; keep existing sources and avoid inventing metrics. Keep motion reduced when the user requests reduced motion.

- [ ] **Step 2: Build the People route**

Mount `EmployeeList` at `/organization/people`, preserving create/edit/deactivate/reactivate, policy override, and attendance-approver behavior without changing mutation payloads.

- [ ] **Step 3: Build direct settings routes**

Use a typed settings-section component to mount each existing management feature at its explicit route. Keep route pages thin, Admin-guarded, and deep-linkable; preserve forms, confirmations, errors, and effective-date behavior.

- [ ] **Step 4: Add role-aware navigation**

Extend `ApplicationShell` Organization navigation with Live, Reports, People, and grouped settings links. Keep Team Attendance and Team Requests separately accessible to Approvers and Admins. Keep every link keyboard reachable and the mobile drawer operable.

- [ ] **Step 5: Verify management route parity**

Manual check each management route with a designated Admin and isolated fixtures. Verify supported actions, cancellation, confirmation, errors, resulting assignments, effective dates, and refreshed scope. Do not use production employee data or perform writes without authorization.

### Task 7: Switch Legacy Routes to Compatibility Entrypoints

**Files:**
- Modify: `hrms-frontend/app/admin/page.tsx`
- Modify: `hrms-frontend/app/approver/page.tsx`
- Modify: `hrms-frontend/app/employee/page.tsx` only if existing compatibility mappings need correction
- Remove only after reference search: superseded dashboard markup/components and stale imports

**Interfaces:**
- Consumes: completed workspace routes and existing role resolver.
- Produces: `/admin` redirects to `/organization/live`, `/approver` redirects to `/team/requests`, and `/employee` continues to map legacy `view=history`/`view=requests` paths to Personal routes. No route bypasses its destination guard.

- [ ] **Step 1: Verify every legacy entry and in-app link**

Search all references to `/admin`, `/approver`, and old tab IDs. Record the compatibility behavior and preserve any links still needed by the product.

- [ ] **Step 2: Add compatibility redirects**

Redirect old manager entry paths only after their replacement routes and navigation are available. Keep role denial in the destination route and retain personal Employee mappings.

- [ ] **Step 3: Remove unreachable presentation code**

Use import/reference checks before deleting superseded route markup or components. Keep shared feature components and API docs. Do not remove the legacy entry URLs themselves.

- [ ] **Step 4: Verify signed-out and denied access**

Check signed-out requests redirect to login; Employee cannot reach Team or Organization; Approver cannot reach Organization; Admin can reach authorized Team and Organization routes. Confirm redirected routes do not expose protected data.

### Task 8: Close Release Checks and Update Handoff Documentation

**Files:**
- Modify: `docs/FRONTEND.md`
- Modify: `docs/PROGRESS.md`
- Modify: `docs/IMPLEMENTATION-PLAN.md` only if the delivered route map or accepted behavior changes
- Modify: `docs/PRODUCT.md` only if an existing business rule or user-facing workflow changed

**Interfaces:**
- Consumes: completed route map, report states, tests, and verification evidence.
- Produces: documentation that distinguishes verified behavior from test-account or hosted-service blockers.

- [ ] **Step 1: Run focused lint**

Run from `hrms-frontend/`: `npm run lint -- <changed paths>`
Expected: no new lint errors in changed files; inherited baseline issues are recorded separately.

- [ ] **Step 2: Run TypeScript and production build**

Run from `hrms-frontend/`: `npm exec -- tsc --noEmit` and `npm run build`
Expected: both pass, apart from documented existing framework warnings.

- [ ] **Step 3: Run pure helper tests**

Run from `hrms-frontend/`: `npm test -- --run`
Expected: all new range, summary availability, bounded-concurrency, and CSV tests pass.

- [ ] **Step 4: Run browser and role matrix**

Use synthetic fixtures for responsive, keyboard, navigation, empty/error, retry, and partial-result checks. Use designated test accounts for OAuth, Admin/Approver scope, hosted mutations, and server-side permission checks. If credentials or hosted semantics remain unavailable, record them as release blockers rather than claiming completion.

- [ ] **Step 5: Update the handoff**

Record only checks actually run, test environment limitations, remaining hosted permission verification, baseline lint/build warnings, and the final routes. Keep screenshots, logs, and docs free of tokens and employee data.