**Backend Checklist**

This document summarizes the Supabase backend surface for this project and provides a sequential checklist to finish and validate backend work: Edge Functions, RLS policies, DB schema, Postgres helper functions & triggers, local helper files, migrations, and recommended next steps.

**Edge Functions**:
- **`auth-me`**: returns current authenticated user/session info for frontend auth checks.
- **`attendance-check-in`**: handles user check-in events (likely verifies JWT and inserts into `AttendanceEvents`).
- **`attendance-check-out`**: handles user check-out events.
- **`summary-daily`**: computes daily summaries (cron or manual aggregation).
- **`summary-aggregate`**: aggregate summaries across time ranges (used by dashboard).
- **`approver-team`**: returns approver/team-specific data for approvers.
- **`approver-requests`**: returns requests for approver review actions.
- **`missing-entry-approve`**: approves a `MissingEntryRequests` item (moves status, records reviewer).
- **`missing-entry-reject`**: rejects a `MissingEntryRequests` item.

Notes: validate each function's entrypoint, environment variables, `verify_jwt` usage, and side-effects (DB writes, notifications). Add tests or local harness if needed.

**RLS Policies (summary)**:
- `AttendanceEvents`:
  - `attendance_insert_combined`: allow insert when `employee_id = get_employee_id_bigint()` OR `is_admin()`.
  - `attendance_select_combined`: allow select for the owner, admins, or direct reporters via `EmployeeReportingStructure`.
- `AttendancePolicies`: admin-only create/update/delete policies; authenticated users can read ref data.
- `EmployeePolicyHistory`: admins view/manage; approvers can view team history; employees can view their own history.
- `EmployeeReportingStructure`: admin-only modifications; select allowed for employee, their manager, or admin.
- `EmployeeRoles` / `Roles`: admin-only modifications; employee/ authenticated selection policies exist.
- `Employees`: `employees_select_combined` allows self, admin, or reporters to select.
- `MissingEntryRequests`:
  - `requests_insert_own`: insert only for `employee_id = get_employee_id_bigint()`.
  - `requests_select_combined`: employee, approver (via reports), or admin.
  - `requests_update_approver` and `requests_update_own`: separate update constraints.
- `Teams`, `ReportingRelationshipTypes`, and other reference tables have `ref_data_select_authenticated` or admin-only policies.

Quick RLS checklist:
- Audit all `create policy` SQL to ensure they call the correct helper functions (bigint vs int) and are tied to least privilege.
- Confirm `is_admin()` and `can_approve_for()` are secure and tested (no accidental privilege escalation).

**Schema Overview (important tables & columns)**:
- `Employees` (`employee_id` PK, `email`, `name`, `team_id` FK -> `Teams.team_id`, `job_title_id` FK -> `JobTitles.job_title_id`, `policy_override_id` FK -> `AttendancePolicies.policy_id`, `contact_no`).
- `AttendanceEvents` (`event_id` PK, `employee_id` FK, `event_timestamp`, `event_type` enum CHECK_IN/CHECK_OUT).
- `MissingEntryRequests` (`request_id` PK, `employee_id` FK, `date_of_entry`, `entry_type`, `proposed_time`, `status` enum).
- `AttendancePolicies` (`policy_id` PK, `policy_name`, `base_required_hours`, `core_hours_start`, `core_hours_end`, `is_global_default`).
- `Teams` (`team_id` PK, `team_name`, `default_policy_id`).
- `EmployeePolicyHistory` (tracks `effective_from`, `changed_by_employee_id`, `change_reason`).
- `EmployeeRoles`, `Roles` (mapping employees to roles like Admin/Approver/Employee).
- `EmployeeReportingStructure`, `ReportingRelationshipTypes` (reporting relationships used by approver logic).
- `JobTitles`, `ExceptionDays`, plus `storage` and `vault` schemas for file/secret handling.

**Key Postgres Helper Functions & Triggers**:
- Auth helpers (provided by Supabase): `auth.email()`, `auth.jwt()`, `auth.role()`, `auth.uid()`.
- Role & identity helpers:
  - `public.has_role(role_name text)` — checks if current JWT email has a particular role.
  - `public.is_admin()` / `public.is_approver()` — convenience wrappers.
  - `public.get_employee_id()` / `public.get_employee_id_bigint()` — map `auth.email()` to `Employees.employee_id`.
  - `public.can_approve_for(target_employee_id bigint)` — used in `MissingEntryRequests` update policy and approver checks.
  - `public.get_employee_policy_for_date(p_employee_id, p_date)` — resolves effective attendance policy for a date.
- Triggers/ops:
  - `assign_default_employee_role` (trigger assigns `Employee` role on new `Employees`).
  - `assign_approver_role_on_attendance_relationship` (trigger assigns `Approver` role to reporters marked for attendance).
  - `check_missing_entry_date` (enforces 7-day limit on `MissingEntryRequests`).
  - `handle_updated_at` / `update_updated_at_column` (keeps `updated_at` in sync).

Notes: review `SECURITY DEFINER` functions carefully (they exist intentionally) and confirm their search_path and parameters are correct.

**Local helper files / wrappers**:
- `lib/supabase/server.ts` — `createServerClient()` wrapper for SSR (handles `cookies()` bridging).
- `lib/supabase/client.ts` — `createBrowserClient()` wrapper for browser use.
- `lib/supabase/middleware.ts` — `updateSession()` used in middleware to refresh session and redirect unauthenticated users.
- `lib/utils.ts` — UI utility `cn()` for className merging (`clsx` + `tailwind-merge`).

**Migrations (high-level list / notable entries)**:
- `20251130185859_add_admin_rls_for_attendance_events`
- `20251201105528_fix_security_and_performance_v2`
- `20251201134927_add_missing_entry_insert_policy`
- `20251202070952_rename_departments_to_teams`
- `20251202104229_add_employees_insert_update_policies`
- `20251204115024_add_leave_to_day_type_enum`
- `20251204210346_add_default_employee_role_trigger`
- `20251204213122_auto_assign_approver_role_on_attendance_relationship`
- plus several `fix_...` migrations that indicate iterative RLS/function fixes.

**Sequential Backend Tasks (recommended order)**:
1. Edge Functions: verify each function's source, expected inputs, and error handling.
   - Confirm `verify_jwt` / auth checks and environment variables.
   - Add unit/integration tests where possible (simulate JWTs + DB using a staging DB or supabase local emulator).
2. RLS Policy Audit: review policy SQL for every table listed in this file.
   - Ensure policies use `get_employee_id_bigint()` (avoid type mismatch) and `is_admin()`/`can_approve_for()` safely.
   - Run integration checks that attempt prohibited operations (e.g., write as non-owner) to verify policies.
3. Postgres Functions & Triggers: review code and security contexts.
   - Validate `SECURITY DEFINER` functions have limited exposure and `SET search_path` when necessary.
   - Ensure triggers (assign default role, handle updated_at) are attached to the intended tables.
4. Migrations & Schema: ensure migrations apply in correct order and run successfully on a staging DB.
   - Double-check the rename `departments -> teams` and constraints renamed as expected.
5. Supabase Client & Middleware: confirm `createServerClient()` and `middleware.updateSession()` execute expected flows.
   - Confirm cookie syncing works on Server Components and Middleware flows.
6. Tests & Monitoring: add automated tests for critical flows (attendance check-in/out, missing-entry request flow, approver actions).
   - Add logging, error monitoring for Edge Functions and critical DB functions.
7. Deploy & Verify: deploy Edge Functions, run migration plan, smoke-test app flows, and verify RLS via test accounts.

**Next actionable steps (pick one to start)**:
- Run a focused test for `MissingEntryRequests` policy: attempt insert as another user and verify rejection; then test insert as owner.
- Review the `attendance-check-in` and `attendance-check-out` edge functions' code and add unit tests.
- Run migrations on a staging DB and confirm `assign_default_employee_role` trigger works as expected when creating new `Employees`.

File: `hrms-frontend/backend-checklist.md`
