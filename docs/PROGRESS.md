# Modernization handoff

**Status.** Local implementation for milestones 1–6 is present on `redesign/frontend-modernization`. Personal, Team and Organization workspaces have dedicated routes; `/admin` and `/approver` remain compatibility redirects. Hosted authorization and mutation checks remain release gates. See the [UX audit](UX-AUDIT.md), [visual specification](MODERNIZATION-BLUEPRINT.md#visual-system) and [ordered plan](IMPLEMENTATION-PLAN.md).

## Verified baseline

| Item | Result |
| --- | --- |
| Git | HEAD `1935cde` (UI refinement merge), with Edge Function reference sync at `8b3cc79`. Existing manifest and lockfile edits preserved. |
| Dependencies | Installed Next.js 16.5.3 and lockfile 16.5.3, with `^16.5.3` in the worktree manifest. HEAD's manifest pins 16.0.5. React 19.2.0, Swagger UI React 5.36.0, Supabase JS 2.86.0 and SSR 0.8.0. Swagger transitive `react-debounce-input` and `react-inspector` peer ranges exclude React 19. `npm ls` reports `ELSPROBLEMS`. |
| Static baseline | Discovery reported **71 ESLint errors and 49 warnings**. The latest full lint run reports **48 errors and 22 warnings** repository-wide; focused lint on the changed workspace files passes. The advisory endpoint failed during discovery. The earlier zero-vulnerability result is historical. |

## Milestone 1 verification

| Area | Outcome |
| --- | --- |
| Real development password auth | Employee, Approver and Admin each completed sign-in, profile resolution, rendered their role dashboard, restored the session on reload and signed out. Employee could not open Admin or Approver content and Approver could not open Admin content. The reported infinite “Signing in…” state did not reproduce. The prior [callback routing fix](../hrms-frontend/lib/supabase/middleware.ts) remains independently reviewable. |
| Session observations | Some Edge reads returned 401 during legacy navigation or sign-out. Stable-session profile and daily-summary reads returned 200 for all three roles, as did the Approver queue and roster. One early mocked Today reload redirected to login. Two later complete mocked runs and the real role reload checks passed. The exact cause of the isolated redirect remains unknown. |
| Real workspace access | The legacy dashboard entry opens Today. Approver sees Team, Admin sees Team and Organization, and the employee fixture sees only Personal navigation. Reload and sign-out were verified on the new workspace. |
| Simulated attendance | Playwright intercepted access verification, attendance writes and supporting read requests. Verified location denial with no write, successful check-in, failed check-out with unchanged status, successful retry, unavailable-summary recovery and paired/open sessions. Verified PKT date and request bounds with a non-PKT browser timezone and eight separate timestamp and rollover assertions. |
| Render and usability | Inspected Playwright CLI snapshots and synthetic screenshots at 1440×950 and 390×844. Verified 320px reflow, keyboard open and Escape for navigation, focus restoration for both dialogs, and selected text/control/focus contrast pairs. No browser runtime exceptions in the passing synthetic runs. Playwright CLI 0.1.26 ran from a temporary installation outside the package tree. |
| Static checks | Focused lint for the new route, shell, attendance hooks and middleware passed. TypeScript and the production build passed. Running lint across all touched files still reports the same five inherited errors and one warning in the Employee route and correction dialog as HEAD. |

## Handoff

- [Today](../hrms-frontend/components/attendance/AttendanceToday.tsx) uses the existing location checks and attendance mutations, a shared [role-aware shell](../hrms-frontend/components/workspace/ApplicationShell.tsx) and a PKT day range. The scoped palette retains the root's installed Inter font. The guarded Employee entry opens Today and maps the old `view=history` and `view=requests` URLs to their new personal routes.
- Interactive API documentation remains in service. Real Google OAuth, token expiry and cross-tab refresh remain unverified. Verify hosted permission and attendance-access rules separately when the relevant milestone needs them. Attendance mutations in this milestone were tested with mocks.

## Visual refinement

- Replaced the tall attendance panel and side rail with a compact masthead and clock/status/action group. The work log uses paired punch marks and a distinct open-session treatment. Worked and required hours share a comparison, with the configured PKT core window given its own label and shown to the minute.
- The hosted daily summary returned HTTP 200 for the designated empty-day Employee fixture, with zero sessions, zero base and effective required hours and a populated core window. The reference handler computes the core window ahead of the weekday-with-no-events branch, which returns `LEAVE` and zero required hours. Today renders the returned zero with context and leaves progress unavailable until there is a positive target.
- Playwright CLI captured desktop empty, active and multiple completed sessions at 1440×950 and mobile at 390×844 using synthetic records. Verified 320px reflow, keyboard drawer close and focus return, summary error/retry and intercepted checkout. Selected text, control boundary and focus token pairs passed contrast checks. The second render aligned the masthead to the content grid, differentiated start/end marks, centered durations on pairs and placed the target beside worked time.
- Focused lint for the shell and Today, TypeScript and the production build passed after the second render. The build continues to emit the existing Next.js middleware deprecation warning.

## Milestone 2 verification

- [Personal History](../hrms-frontend/components/attendance/PersonalHistory.tsx) uses the existing aggregate endpoint with inclusive PKT `from` and `to` dates. It restores applied dates on reload and Back, offers quick ranges, and expands the shared timeline for recorded sessions. The month-to-date summary retains the existing completed-day cutoff. Unrecorded days are labeled “No attendance,” since the summary can infer `LEAVE` without a leave request.
- [Personal Requests](../hrms-frontend/components/attendance/PersonalRequests.tsx) retains same-date pairing, per-entry review outcomes and the existing correction dialogs. The navigation cue records seen outcomes per employee. Edits still require an owned pending entry. A zero-row update refreshes the list and reports that the request is no longer editable.
- Playwright verified the personal routes with designated Employee, Approver and Admin sessions. Verified signed-out redirects, the Employee compatibility paths, date filtering and invalid-date fallback, keyboard session expansion, and 320px reflow. Synthetic data produced the four desktop and mobile captures. The intercepted request suite verified two paired inserts, one checkout-only insert, two pending edits and one denied stale edit. Future time and dates outside the PKT correction window were blocked in the browser.
- Eleven date and grouping assertions passed, including PKT midnight in a non-PKT browser timezone, leap-day parsing and pending session status. Month and history totals continue to come from the hosted summary contract.
- Post-review fix: History's filter and results siblings shared one React key. They now use distinct `filters:` and `results:` keys.

## Milestone 3 verification

- **Routes.** [Team requests](<../hrms-frontend/app/(workspace)/team/requests/page.tsx>) requires the Approver gate, which admits Admins, and reads the `approver-requests` Edge Function. [Organization requests](<../hrms-frontend/app/(workspace)/organization/requests/page.tsx>) requires Admin and reads pending requests directly under RLS. [`ReviewQueue`](../hrms-frontend/components/review/ReviewQueue.tsx) mounts only the selected source. The legacy `/approver` and `/admin` entry points now redirect to their workspace destinations.
- **Selection and scope.** The URL stores only `?request=<id>` of any entry in the item. Invalid IDs show a notice. A well-formed ID outside the loaded queue shows “Request not in your queue” without naming the cause. The queue cache keys now include the reviewer's employee ID.
- **Pairing.** [`groupReviewItems`](../hrms-frontend/lib/review-requests.ts) pairs a check-in with the next later check-out for the same employee and date. Repeated same-type requests and check-outs with no earlier check-in stay separate items. The previous queue kept only the first of each type per day.
- **Decisions.** [`useReviewDecisions`](../hrms-frontend/hooks/useReviewDecisions.ts) approves the check-in, then the check-out, and skips the check-out when the check-in fails. Rejections run independently. Each entry reports its own outcome. Failed entries stay pending and retryable, and no decision retries automatically after an ambiguous network error. Per-entry locks stop repeat clicks. Rejection opens a confirmation listing the affected entries. A partial result keeps a snapshot of the item on screen with each outcome. After each run the queue, attendance and summary keys are revalidated and focus returns to the heading. The 1-second wait between paired approvals was removed because each approval already awaits its response.
- **Evidence.** The detail shows proposed PKT times, reasons and the day's recorded sessions from `summary-daily`. A denied or failed read shows an inline retry and does not block the decision.
- **Copy.** The rejection toast in the legacy queue no longer claims the employee was notified. The hosted handler only updates the request, and the employee sees the outcome in Requests.
- **Verified here.** Focused ESLint on the new and changed files, TypeScript and the production build passed. Eleven grouping and URL-parameter assertions passed through a temporary Node script, including same-day duplicates, unpaired check-outs, cross-employee separation, ordering and the approver-source shape. A production server redirected signed-out requests for both routes to `/login`.
- **Not verified.** No designated Approver test session or hosted mutation fixture was available. A pre-existing local Test Admin session was used only for read-only route and layout inspection; no management or review writes were attempted. The hosted `can_approve_for` definition is external. In the reference handlers, approval gives Admins a bypass while rejection relies on `can_approve_for`.

## Milestones 4–6 implementation

- **Reporting and team attendance.** Added the guarded Team Attendance and organization attendance report routes, inclusive PKT URL ranges, bounded summary fan-out, explicit unavailable metrics, retry, employee detail, and safe CSV export. The report remains policy-based and separate from live presence.
- **Live operations and management.** Added `/organization/live`, `/organization/people`, and all eight direct Organization settings routes. The organization segment has an Admin guard. Live counts use active employees and latest events to identify open sessions; unsupported late, early, and violation placeholders were removed. The recent event list is PKT-formatted, searchable, refreshable, and capped at the latest 100 events.
- **Operations-first refinement.** Flattened Today and Organization Live into clearer ledger sections, strengthened the presence and worked-time hierarchy, and named the live summary, team, and activity regions for assistive technology. At 320px, the shared account control keeps its 44px target and accessible name without crowding the brand.
- **Migration and cleanup.** Admins land on Live attendance, Approvers on Team requests, and Employees on Today. `/admin` and `/approver` preserve their entry points as redirects. The superseded organization summary card/table were removed; API docs remain unchanged.
- **Verified locally.** After this refinement, all **23 tests** pass; changed workspace files pass focused ESLint; and `tsc --noEmit` passes. The prior production build for milestones 1–6 passed with the existing Next middleware-to-Proxy deprecation; a new build was not run while the shared dev server was active. Read-only inspection of Today and Live at 1440px, 390px and 320px found no document overflow or brand/account collision; the narrow Account menu opens by keyboard and returns focus. The dense team table scrolls within its own container.
- **Release gates remain.** Verify Admin and Approver scope, denied access, reporting parity, approval/rejection outcomes, employee and policy mutations, and partial hosted failures with designated accounts and isolated fixtures before release.

## Pitch polish

- Team and Organization now expose a contextual desktop rail. Organization separates live operations, the directory, attendance rules, and access settings. The existing responsive drawer remains the narrow-screen entry.
- Live attendance gives open sessions visual priority while retaining active employee totals, team presence, and recent events.
- Signed-in visitors without the required role see a stable denial and a link to their authorized workspace. Signed-out requests still go to login. Hosted authorization and business contracts remain in place.

## Graphite visual direction

- The shared workspace now uses graphite surfaces, violet actions and semantic mint/amber states. The desktop header aligns to the management frame, and the shared content starts closer to the header.
- Live Attendance presents open sessions as its primary metric, uses the available headcount to show the open-session share, and places team presence and recent activity side by side on wide screens. Team columns reflow on mobile. Event rows retain a full timestamp in their accessible label.
- Today uses a compact clock and daily-hours column beside the work log on desktop. The clock remains first among those controls on mobile. The work log plots recorded intervals against the 24-hour PKT day, ending an open interval at the current attendance clock. Incomplete punches remain in the detailed log. Check-in and correction actions continue to use the existing authorization and hosted contracts.
