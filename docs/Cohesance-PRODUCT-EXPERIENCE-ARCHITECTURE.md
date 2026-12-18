# Cohesance — Product Experience Architecture
**Version 1.0 · 18 December 2026 · Design and implementation specification for Antigravity Hydrogen**

**Scope:** reconstruct the existing HRMS frontend around complete user journeys. Keep hosted Supabase, current business logic, authentication, permission boundaries and working integrations intact. This specification replaces previous *visual and experience* decisions, not engineering safeguards. It is not a new feature wishlist or a backend migration.

## 0. Read this first (agent execution contract)

The objective is a premium, intelligent enterprise workforce product, not a themed CRUD application. Cohesance's strongly gold-forward obsidian identity remains the aesthetic direction; the supplied visual references are inspiration, not a template. Design the real product around the user's work, not the reference image or current component tree.

**Required outcomes:** a small and understandable navigation model; contextual actions; personal, manager and admin experiences with different priorities; useful temporal and relational data presentation; consistent design; no lost functionality; no expensive or invented insights.

**Design freedom:** the exact arrangement, visual language, typography, brand mark, component library and frontend structure are open to improvement. The wireframes below describe information relationships and task priorities, not rigid pixel positions. Challenge a proposed component if another interaction is more effective, but meet the acceptance criteria. Do not add an element solely to fill an empty area. Preserve semantic states, not existing markup.

**Working branch:** use the user's current local `redesign/enterprise-v2` checkout. Check Git status and preserve local changes. This document was written externally; it does not modify the repository. The remote V2 ref returned 404 when checked, so the repository evidence is from `backup/modernization-v1`; the latest V2 appearance is evidenced by the 18 screenshots from 09:54:55–10:01:16 on 18 December. Reconcile actual local route/component differences with a focused inspection before implementation. Do not assume earlier V1 docs reflect V2 precisely.

**How to run:** read root/frontend AGENTS.md and relevant PRODUCT/FRONTEND docs once. Start with the application shell and first integrated flagship workflows described in §12. Do not generate a replacement audit, another master blueprint or a separate production app. Use a fixture-only preview of real components where needed. Stop for one visual/interaction checkpoint before broader rollout. See the compact kickoff instruction in §14.

## 1. Evidence and design diagnosis

### What is verified
- Repository baseline: Next.js App Router, React, TypeScript, Tailwind, local Radix/shadcn primitives, TanStack Query, Supabase Auth and hosted Edge Functions/Postgres/RLS. The backup contains dedicated personal/team/organization routes, shared attendance and review logic, reporting utilities, and tests.
- User's local setup: Next 16.5.3, React 19.2.0, 23 tests passed, TypeScript passed, development app responding, Playwright CLI 0.1.26, environment file exists. This is a historical baseline, not a fresh V2 test.
- Latest screenshot set (all 18 inspected): dark gold Cohesance shell, Organization/Team/Personal overview, a compact personal action, attendance page, range report, people list with inspector, distinct team/organization queue views, management tables. Admin screenshot is not evidence of Employee/Approver-specific layouts or permissions.
- Supabase is the production authority. Local backend handlers are read-only contract references. Hosted RLS/RPC and live behavior are not guaranteed by source alone.

### What the screenshots actually show

| Capture suffix | Observation | Design consequence |
|---|---|---|
| 095455 | Overview with live counts, team distribution, operational attention, governance shortcuts | Keep action center; remove repeated governance directory; move detailed monitoring into Attendance |
| 095509 | Empty work log dominates main area while clock and hours are on side | Bring today's action, worked/target and sessions into one workday view; show history nearby |
| 095530 | Date range then daily table then a separate dense month-to-date summary | Give period overview and daily selection a common context; clearly distinguish month vs selected range |
| 095550 | Empty requests list predominantly fills page | Integrate requests with the personal timeline and keep a dedicated requests view |
| 095631, 095644 | No direct reports, no pending requests in team scope | These are legitimate states; clearly explain scope instead of padding them with generic content |
| 095653 | People directory already has list and selected employee inspector | Extend the inspector into a meaningful employee-centered record rather than replacing a useful pattern |
| 095708 | Live attendance repeats overview counts and team rows | Live view should answer who is currently recorded, which events occurred, and how fresh the data is |
| 095845 | Organization approvals shows two pending items, direct-report scope empty | One Inbox presentation with explicit scope; retain different handlers and authorization |
| 095908 | Report displays **18/18 loaded** and zero hours for the selected empty period | Earlier unavailable-summary concern is not reproduced in this capture. Explain known zero vs no records; retain failure states |
| 095925–100116 | Eight administration screens: mostly title + toolbar + bordered list | Consolidate by purpose, provide record context, use calendar/relationships where those representations actually help |

The latest overview includes unassigned employees (7 of 18 active in that captured dataset). Do not treat the earlier missing-unassigned concern as an unresolved bug without rechecking. Do not embed captured employee names, emails, IDs, or real data in examples, fixtures or evidence. There are blank areas in sparse captures, but sparse data itself is not a defect; the solution is intelligent grouping and useful states, never invented content.

**Root cause:** page-oriented design exposes implementation entities and makes the user remember where related data lives. Existing screens are broadly reachable, but workflow context is lost across pages. Visual consistency improved; the information architecture remains largely one destination per feature.

## 2. Product model and navigation

Use one stable shell with **five principal destinations plus Settings**. A user's available destinations derive from authenticated capability and scope, not arbitrary role switching. Do not design a second sidebar of database tables. Local tab links are routes or URL-backed views, not hidden React state.

| Primary destination | Employee | Approver | Admin | Default intent |
|---|---|---|---|---|
| Home | Yes | Yes | Yes | What matters now and what should I do? |
| My work | Yes | Yes | Yes | Record work, understand my history, correct entries |
| Inbox | No reviewer inbox | Direct-report review | Authorized team and organization sources | Resolve pending decisions |
| People | No global directory | No global directory unless explicitly authorized | Directory, departments, structure | Understand/manage a person or organizational unit |
| Attendance | No management view | Direct-report records | Live, records/analytics | Monitor and investigate workforce attendance |
| Settings | No admin settings | No admin settings | Organization, attendance rules, access | Configure reusable policies and definitions |

Personal account controls (sign out, theme) stay discoverable for all roles. Keep Home role-adaptive: personal for Employee, team supervision for Approver, organization attention for Admin. Users with multiple roles retain personal tools. An Admin choosing Direct reports is changing data scope, not impersonating an Approver. Do not advertise scope not supported by the source.

### Workspace structure and canonical navigation
- **Home:** one role-aware landing. No permanent duplication of entire modules.
- **My work:** Today / Timesheets / Requests, with shared workday context, date selection linking history to correction.
- **Inbox:** one review workspace, scope control (Direct reports / Organization as permitted), queue search and selection. Status history only if an existing authorized source supports it; pending-only is acceptable.
- **People:** Directory / Departments / Reporting structure. A selected person or department has its own addressable record. Place job titles and relationship definitions under Settings, but provide context links from a record.
- **Attendance:** Live (admin only) / Records (relationship-scoped or organization as separately authorized) / Analytics (admin reports; scoped aggregate only if verified). Do not create extra Analytics screen if it merely duplicates report.
- **Settings:** Organization (job titles, relationship types; links to teams/structure), Attendance rules (policies, exception days), Access (roles, assignments). Grouped landing with direct sublinks; each existing operation still reachable.

**Navigation targets:** Admin at most six persistent primary destinations; Approver four; Employee two. Settings sections open locally, not permanently expanded in primary navigation. Every existing capability accessible through at most one workspace and one local view, with record-specific actions directly available. Dropdown nesting must not hide commonly used tasks. Preserve back/forward and reload, selected date/scope/search, and detail identity in URL when safe.

### Compatibility mapping (proposed URLs, not a mandate to rename files)
Prefer aliases over duplicate implementations. Reuse current route groups and guards; map old URLs to a canonical composed surface with the equivalent scope. Preserve recognized query parameters, validate IDs/ranges/scope, avoid redirect loops, and retain deep links.

| Existing entry | New destination / proposed URL |
|---|---|
| /, /dashboard | /home (authenticated role resolver and true overview) |
| /employee, `?view=history`, `?view=requests` | /my-work, /my-work/timesheets, /my-work/requests respectively |
| /attendance/today | /my-work |
| /attendance/history | /my-work/timesheets (from/to retained) |
| /attendance/requests | /my-work/requests |
| /approver, /team/requests | /inbox?scope=direct (request selection retained) |
| /organization/requests | /inbox?scope=organization |
| /team/attendance | /attendance/records?scope=direct |
| /admin, /organization/live | /attendance/live (legacy admin shortcut retained; login goes Home) |
| /organization/reports/attendance | /attendance/analytics (date/team/search retained) |
| /organization/people | /people |
| /organization/settings/teams | /people/departments |
| /organization/settings/reporting-relationships | /people/structure |
| /organization/settings/job-titles | /settings/organization/job-titles |
| /organization/settings/relationship-types | /settings/organization/relationship-types |
| /organization/settings/policies | /settings/attendance/policies |
| /organization/settings/exception-days | /settings/attendance/exceptions |
| /organization/settings/roles | /settings/access/roles |
| /organization/settings/role-assignments | /settings/access/assignments |
| /login, /auth/callback, /api-docs | Retain actual endpoint and behavior |

Use URL route guards and backend authorization separately. A disabled or hidden link is not security. Do not change API docs exposure or Swagger behavior without user approval. Confirm current V2 routes before mapping; additional aliases from V2 must remain functional.

## 3. Interaction architecture: context follows the user

Three patterns create the biggest improvement across the product:

1. **Object-centered records:** employee, department, policy and relationship records expose relevant existing information and actions in context. Directory-wide/bulk actions remain available at their source. Do not duplicate mutation implementations inside every inspector.
2. **Task-centered workspace:** Inbox keeps the queue, selected evidence and decision together. My work keeps attendance and correction context together. The Home attention list navigates directly to filtered operational work.
3. **Temporal and relational views:** use calendars for days, timelines for sessions, a matrix for comparing daily records only if per-day data is already available, a graph for typed relationships, and tables for exact multi-record comparison.

### Interaction rules
- Each screen has a clear primary task, nearby relevant actions and contextual evidence. Put the action beside the information it affects.
- A selected employee opens a lightweight inspector (desktop) or full-height detail view (phone). Full profile routes are shareable subject to authorization; dismiss returns to exact list selection, filters and scroll.
- Filters apply to the visible scope; show active conditions and clear/reset. Compact toolbar with date/range, scope, search and one main action; no oversized empty filter card.
- Use single-instance dialog/form components for create/edit and precise confirmation. Multi-step side effects must show partial failure and recovery, never unconditional success. Preserve validation.
- Use bulk interactions only where existing mutations support them (not arbitrary bulk approval). Show selected count, affected scope and confirmation. No destructive action buried under ambiguous icons.
- Optional command palette can index authorized destinations and already authorized loaded entities without additional broad reads. No fake global search, notification center, AI assistant, or universal actions. Visible navigation remains sufficient.
- Keep query-backed lists intact while selecting details. Persist URL filter context; no fetching every detail in anticipation of a click.
- Use responsive adaptation, not simply scaling a desktop screenshot. Narrow screens show main content, then contextual details when opened; keep key action reachable.

## 4. Role-specific Home compositions

### Employee — personal workday
Default question: **Am I checked in, what is my workday status, and what needs my attention?**
- Header: date in PKT, current personal state, one next valid action.
- Main focal region: today session timeline with worked and server-reported target, core window and pending correction if relevant.
- Adjacent region: weekly recorded-day breakdown (from existing aggregate response if present); recent requests with review outcomes; one link to timesheets.
- Month-to-date insight: compact, clearly labeled completed-day cutoff; do not duplicate the selected-range summary.
- Empty day: "No attendance recorded today", next action and supported policy context; no false absence, no progress percentage with zero target.
- On mobile, primary next action and status visible without horizontal scrolling.

### Approver — team work and evidence
Default question: **Which decisions or team records need my review?**
- Header: attendance-enabled direct-report scope and PKT date/range.
- Lead with pending requests, oldest pending based on available dates, and any failure/retry state; select deep link to Inbox.
- Team roster/period snapshot with only supported metrics and counts. Use short comparison breakdown from loaded data; do not show company data.
- Compact personal action independent from team scope; no privilege expansion.
- No direct reports state: explain relationship scope and how to contact appropriate administrator; no global employee list.
- Distinguish an empty queue from a failed or unauthorized request.

### Admin — workforce decision center
Default question: **What is happening across the workforce, what needs attention, and where should I act?**
- Header: organization scope, as-of PKT/time and explicit data freshness.
- Compact signal strip: active employees, current open check-ins, pending requests, optionally known team assignment count. Each leads to the relevant filtered workspace.
- Large focal region: actionable issues and workforce context (e.g., pending corrections by age, unassigned active employees if current data supports); no unverified compliance/absence alerts.
- Secondary region: team distribution with unassigned and totals verified; recent events preview, not entire Live page.
- Historical overview only if inexpensive valid aggregates already available. Otherwise link to Analytics instead of loading N employee summaries on Home.
- No grid of links to every settings entity. Settings are reachable via navigation and contextual links where the work warrants.

Example information arrangement (desktop; spatial proportions flexible):
```text
┌ shell: Cohesance / scope + date + account ─────────────────┐
│ Home    │ Workforce overview                    as of PKT │
│ My work │ personal status/action (compact)                │
│ Inbox   │ active headcount | open sessions | review queue │
│ People  │ action center            │ team distribution   │
│ Attendance│ pending requests        │ assigned/unassigned│
│ Settings│ unresolved assignment    │ scope drill-down    │
│         │ recent activity preview  │ open Live workspace │
└──────────────────────────────────────────────────────────┘
```
Do not require all regions when no meaningful data exists. Prioritize tasks even in sparse fixtures.

## 5. Personal work: combine today, history and requests

### Today
- Compact connected control for server-anchored PKT clock, current state, check-in/out, location access validation, pending state and truthful server response. Keep the primary action above fold; do not expose unsupported break controls.
- Session pairing timeline: ordered starts/ends, durations, visibly open sessions and orphan events, actual recorded times distinct from local click time. Allow several sessions. No synthetic completion.
- Worked/required comparison; separately label policy core window, effective required time and penalties where actually returned. On no-punch zero-required day, explain server's zero and do not infer an absence or a leave.
- Correction action contextual to selected day/session when permitted. Retain existing today-through-seven-days window, no future times, pair or checkout-only modes.
- Include adjacent lightweight weekly view / recent review outcomes with route links, as backed by existing loaded data.

### Timesheets
- One range toolbar with previous/next period, quick ranges and explicit apply if existing backend cost calls for it. Preserve PKT inclusive date semantics and URL.
- Summary band for the selected period: worked/required, raw/net violations and compensatory values as actually exposed; preserve labels and definitions instead of merging them.
- Default calendar or compact daily rows based on usability; toggle List / Calendar if both render from the same per-day response. Calendar cells show date, recorded hours, exception/status as returned; keyboard-accessible day selection.
- Selecting day opens detail with ordered sessions, missing/orphan marks, policy outcome and available correction. Preserve month-to-date completed-day cutoff in a separate labeled region (do not combine month and range).
- If aggregate lacks per-day details, use existing daily disclosure on demand, never fire one request per cell. Keep full accessible list alternative.
- Month/weekly trends derived only from complete known daily entries. Missing values are gaps, not zeros.

### Requests
- Requests view groups legitimate paired entry IDs while showing individual outcomes (pending/approved/rejected/partial). Preserve previously reviewed cue, ownership, pending edit rules.
- Selected request shows submitted/proposed times, reason and reviewer outcome/timestamp if supplied, plus link back to day.
- No history: one concise explanation of how correction works and action if eligible. No enormous empty card. No fake request timeline or invented notification.
- Submit/edit using existing forms, contextual prefills validated again. On stale edit/zero rows, refresh and report state changed; avoid claiming success.

Personal layout contract:
```text
My work   [Today | Timesheets | Requests]       date / scope
┌ Today's status + next action ┐ ┌ Week / recent reviews ┐
│ worked vs target; core hours │ │ recorded-day context  │
│ started / ended sessions     │ │ outcomes / shortcuts  │
└─────────────────────────────┘ └───────────────────────┘
Timesheets: range + period totals → calendar/list → selected day inspector
Requests: request list → selected request evidence → edit if still pending
```

## 6. Inbox: review evidence, not cards

Consolidate Team Approvals and Organization Approvals into a single user-facing workspace. **Keep two data adapters.** The team Edge handler and admin direct RLS query are not interchangeable. The team roster is attendance-enabled direct reporting; the baseline admin branch of the team handler can return wider results. Do not label data direct reports if it cannot be verified as such; preserve actual authorized scope or derive intersection only from a verified roster and existing semantics, confirm with owner if scope behavior would change.

- Scope selector only where permitted; only selected adapter mounted, no double polling or duplicate counts. Search/sort existing loaded queue; group paired entries via current grouping rules, not just employee/date guesses.
- List shows employee identity, proposed correction type/date, pending count, submission age if available. Keyboard navigation and filter context preserved.
- Selected evidence: recorded day/session sequence; proposed change per entry; reason; validation issues; authorization state. Side-by-side or annotated timeline as appropriate. Do not fabricate original record when fetch fails.
- Decision controls tied to affected entry and actual authorization. Approve ordered pair using existing useReviewDecisions; retain each entry result, partial success details, safe retry only failed/pending entries. Reject semantics differ from approve (hosted can_approve_for); verify independently. No automatic bulk approval.
- After success refresh affected scopes and attendance summary, keep next actionable selection; optional explicit "Approve and next" only if action remains per-entry and confirmation is safe. Preserve scroll and focus. If request changed concurrently, refetch.
- Empty direct reports vs no requests vs error vs partial data distinct. No history tab unless authorized history query is already present. Mobile list → evidence page → return to same queue.
```text
Inbox     Scope [Direct reports / Organization]  Search
┌ Queue ~30% ──────────┬ Evidence + decision ~70% ───────────┐
│ pending group       │ Employee, date, original sessions  │
│ selected group  →    │ Proposed check-in / check-out     │
│ other pending group  │ Reason, validity and per-entry    │
│                      │ outcomes                           │
│                      │ Reject / Approve eligible entry   │
└──────────────────────┴────────────────────────────────────┘
```

## 7. People and organization: one connected record system

### Directory and profile
- Compact directory toolbar: search name/email, relevant department/status filters, add employee. Use actual identity IDs (duplicate names possible). Readable table with name, team, title, active status; add role/policy info only when already available and useful. Sorting/filtering based on correct dataset, visible result count.
- Row selects record inspector; deep profile views: Overview (identity, employment), Attendance (existing range summaries), Relationships, Access. Show data only to authorized Admin. Do not expose new employee directory to Approver.
- Overview includes current team, job title, active/inactive, effective or configured policy, explicit override and reporting relationship details where verifiable. If historical effective policy cannot be obtained from existing endpoint, label configured/default/override separately; never claim inferred effective policy.
- Edit employment or attendance approver via existing EmployeeForm and useEmployees logic. Provide link to policy assignment/effective-date or roles editor pre-scoped to employee. Reuse independent mutation components, confirmation and invalidation. Deactivation is not permanent deletion. Preserve reactivation or other existing operations if present.
- Select employee from report or org structure opens authorized detail with preserved original date/filter and ability to return. Do not prefetch every profile.

### Departments
- Explorer/list with members count, default policy and relevant unassigned group. Selecting department reveals member list, supported metadata, linked policy and edit operation.
- Create/edit/remove using existing team operations and existing dependency/confirmation behavior. No fictional department manager or budget. Show active vs inactive denominator clearly.
- Selecting unassigned opens filtered People; assignment via existing employee edit only, unless verified bulk supported.
- Job title link goes to Settings taxonomy and can filter assigned people where loaded.

### Reporting structure
- Render actual typed directed links (employee reports to another employee), not a forced single-root tree.
- Offer compact graph for selected person/team/relationship type, and equivalent searchable list. Clearly label attendance-enabled vs organizational-only edges; multiple types, disconnected nodes and cycles must render safely. Avoid claiming an org hierarchy from job title alone.
- Provide Add relationship and remove existing relationship with current hook; edit only if supported, otherwise existing explicit remove/add workflow with confirmation. Preserve relationship type filtering and IDs.
- Filter by person/manager/type, scope to selected neighborhood for legibility, use list fallback on mobile and keyboard. Link to Relationship Types in Settings. Avoid adding graph library unless necessary for usable layout.
```text
People [Directory | Departments | Structure]
Find people / department / status        + Add employee
┌ Searchable list ───────┬ Selected person ─────────────────┐
│ name | team | title    │ identity / employment / status   │
│ selected employee  →   │ policy + assignment context      │
│ other rows             │ reporting + attendance approver  │
│                        │ access + authorized edit links   │
└────────────────────────┴───────────────────────────────────┘
```

## 8. Attendance management: monitor, investigate, analyze

### Live (Admin only)
- Date/as-of PKT, refresh/freshness indicator, scope/team/search filter. Live describes latest recorded event, not physical presence or availability. No websockets promise unless already exists.
- State counts: active employees, open sessions, no open session (not absent). Optional current logged session duration based on verified start, marked ongoing, not official worked hours.
- Main operational list by employee/team with last event and time, clearly distinguish no events from completed checkout if all day events are actually available. Use data from existing authorized snapshot/event readings; if source returns only aggregate, do not invent person-level state. Inspect existing direct RLS reads before adding a scoped query.
- Secondary latest-event feed (max 100 baseline), search/filter according to existing capability. Show freshness, not invented real-time animation. Selecting a row opens employee/day or report with filter context.
- Team distribution is supporting drill-down, not another duplicate overview panel. Optional time-of-day lanes only for selected subset and when actual session data exists; do not imply scheduled shifts.

### Records (Approver or Admin with explicit scope)
- Scope from actual roster or authorized organization report source. Team filter is not synonymous with attendance-enabled direct reports. Explain scope in UI.
- Range and employee search; row-level worked, required, violations, unrecorded days as available; expandable per-day details.
- Optional compact week matrix if aggregate provides daily records without extra fan-out; cells encode recorded hours/outcomes with text, drill into same details. If not, use efficient range table with one selected detail.
- No direct reports state keeps scope context; no auto fallback to organization. Admin organization records can use the existing report query and associated controls rather than a new data path.

### Analytics and export (Admin)
- Filter bar: inclusive date range, team including Unassigned, employee search; explicit applied range. Show loaded/total count and partial failures near results.
- Valid summary totals computed from successful rows only, denominator and missing count declared. A chart such as worked vs required by team can be derived from those same rows; if nothing recorded, chart state explains rather than filling with sample bars. Trend only if existing per-period data is complete; no N×days fan-out.
- Main table preserves existing fields and row details; link to selected employee's day/period. Preserve CSV semantics/safety, including existing handling of partial reports; do not silently export failed rows as zeros. Confirm exact current utility behavior before redesign.
- Retry failed subset via existing bounded concurrency; no extra report call on Home or Live. Preserve fields not used by chart in detail or export.
- Data visuals should answer one question each. Include accessible data table or text equivalent; no ornamental pie/donut for a zero denominator.

## 9. Settings: configure once, understand impact

Settings landing grouped by purpose with readable labels. Every subview is deep-linkable and actual operations reachable, without global nav expansion. Simple lists of three roles or five titles need not be artificially dashboard-sized.

| Subview | Primary arrangement and contextual content | Existing functionality to protect |
|---|---|---|
| Organization / Job titles | Compact taxonomy by actual seniority level, code/name search, selected title details and linked people where data supports. No arbitrary level progress bars. | Existing create/edit/delete constraints, active state if supported |
| Organization / Relationship types | Type list with attendance-enabled flag explained; selected type shows existing usage if loaded; link to structure. | Existing add/edit/delete and attendance authorization effect. Explicit warning before relevant change; no invented permission toggles |
| Attendance / Policies | Policy library + selected policy inspector; show required hours, core-window time range, default/assigned context, active state and actual applicable fields. Use a 24h strip only if core window semantics verified. Assignment action shows selected staff, effective date, override/default impact. | Existing defaults, override, bulk assignment, effective dates, EmployeePolicyHistory and multi-step side effects; never silently drop history |
| Attendance / Exception days | Month calendar plus compact timeline/list of exceptions, date/type filters, selected date detail, add/edit/delete. Weekends are policy-defined; distinguish exception type and applicable date, not inferred leave. | Existing ExceptionDays CRUD, half-day/holiday semantics, summary invalidation; do not add regional calendars or leave |
| Access / Roles | Definitions and context for existing roles, clearly distinguish configured labels from backend-enforced capabilities. Show supported actions only. | Role create/edit/delete constraints; protected roles/actions as existing; no new permission engine or arbitrary RBAC matrix |
| Access / Assignments | Searchable person-by-role table/matrix with current assigned roles, edit access from selected row/profile; existing assignment form/constraints. | EmployeeRoles mutations, preserve multiple role assignment and role precedence; no mass role grant without support |

For configuration changes show intended target, scope and effective date where applicable, server result and partial failure. No fabricated audit trail, policy preview engine, version history or role capability editor; expose only verified data. Link to impacted entities when authorized. Keep settings forms understandable on 390px width.

## 10. Data and behavior invariants (non-negotiable)

| Subject | Source / invariant |
|---|---|
| Identity | AuthContext → auth-me; authenticated employee, assigned roles, server time. Missing employee dedicated state. ProtectedRoute and backend checks remain. Highest-role landing order Admin → Approver → Employee |
| Attendance writes | useLocationAccess → verify-access GPS/IP preflight → attendance-check-in / attendance-check-out. Server derives identity/time; same PKT date, no duplicate open session, checkout requires last check-in. No self-created event or client override |
| Daily summary | useDailySummary → summary-daily; actual returned core-window/required/hour/session fields; reconcile DTO differences at boundary. Zero required on empty weekday can be intentional. No fake policy target |
| Range summaries | useAttendanceSummary/useTeamSummary/useAllEmployeesSummary → summary-aggregate; self/admin/attendance-enabled direct-report authorization. Inclusive PKT bounds, existing completed-day cutoff, compensatory and net violation semantics. Keep available/unavailable distinction |
| Corrections | MissingEntryRequests via RLS, useMissingEntry; date today through seven days prior, no future times, pair or checkout-only, owner and pending filters; reviewer metadata and per-entry state. useReviewDecisions orders existing pairs, no invented batch endpoint |
| Approval scopes | approver-team/approver-requests handlers vs usePendingRequests direct RLS. Approve admin bypass/relationship logic, rejection separate can_approve_for RPC; verify hosted behavior. Never infer authorization from visual role badge |
| Live | useOrgSummary/useTeamsSummary/useAdminActivityFeed: active employee population, latest PKT event and latest 100 events. No-open-session ≠ absent. Do not label check-in as physical presence |
| Employee management | useEmployees/EmployeeForm; deactivation, team/title, attendance approver, policy override and history side effects |
| Configuration | useTeams, useJobTitleManagement, usePolicyManagement/PolicyForm, useExceptionDays, useRoles, useEmployeeRoles, useRelationshipTypes, useReportingStructure. Preserve existing RLS/validation and invalidate dependent query keys |
| Dates & privacy | PKT UTC+5 day boundaries; preserve timestamp representation and request bounds. Do not expose service role credentials, raw auth state, employee PII or real mutations in tests |

### Metric dictionary (only show what is justified)

| Metric | Rule and fallback |
|---|---|
| Active workforce | Count active employee IDs within authorized dataset; unique IDs not duplicate names |
| Open sessions | Count active employees whose latest same-day event is CHECK_IN, via existing snapshot semantics |
| No open session | Active total minus verified open count for identical scope/date; includes no punches and completed checkout |
| Recorded attendance | Only if same-day event coverage and authorized distinct count known; otherwise omit |
| Team membership | Actual assigned team and explicit Unassigned; sum against identical population, not team rows alone |
| Queue workload | Pending entries or grouped requests, label which; no double counting between overlapping adapters |
| Worked/target | Actual summary values; ongoing vs closed distinction, no recomputing policy. If target zero show no ratio |
| Net violation | Backend returned value after compensation; do not derive from arbitrary difference of required/worked |
| No attendance | Existing inferred LEAVE/no-event status mapped to neutral wording; does not mean approved leave or proven absence |
| Historical trends | Only complete/known buckets from existing data; gaps for unavailable; label covered dates, scope and completeness |
| Coverage | Loaded successful rows / requested rows, active filters clearly applied; partial totals labeled |

No payroll, leave balances, recruitment, shift scheduling, break punches, fake notifications, predictive AI or invented performance ranking. Future features separate from redesign.

## 11. Visual and system language

Gold-forward obsidian is a preference, not a rigid palette. Develop a bespoke premium brand with deliberate material contrast and rich gold expressed in appropriate navigation, key decisions, hierarchy and selected states. Avoid merely black backgrounds and yellow buttons. Visual references are creative direction; do not copy proprietary UI or illustrative unsupported capabilities. Primary dark mode and cohesive warm white/gold light mode from semantic tokens.

- Define surface tiers, text hierarchy, border/focus, action, selected, success, warning, danger and neutral roles; gold is brand, not inherently a warning. Use readable body typography and tabular numbers. Purposeful whitespace; avoid gilding every border, decorative gradients, generic hero text, repeated badge/stats.
- Desktop shell with usable content width, consistent baseline and flexible columns, not one oversized centered card. Align filter controls and tables, compact but touch/keyboard usable.
- Distinct screen rhythms: Home is insight/action, My work is day and timeline, Inbox split evidence, People record-centric, Attendance monitoring/analysis, Settings precise configuration. Reuse consistent primitives without forcing identical page scaffolds.
- Reuse existing UI primitives and controlled accessibility behavior; add table/chart/graph libraries only if needed. Keep Next/React/TanStack Query/Supabase unless justified. No full framework rewrite for aesthetic reasons.
- Common states: loading skeleton preserving structure; no data vs filtered-empty vs forbidden vs network error vs partial stale; one useful next action, no generic filler. On failures retain valid previous context only with stale label. Error recovery inline and accessible.
- WCAG 2.2 AA target: keyboard operation; visible, unobscured focus; labeled fields/buttons; semantic tables; non-color status cues; normal text contrast >=4.5:1 and large >=3:1; UI boundary/focus contrast as applicable. Test mobile 390 and 320 widths, reduced motion, drawers/escape/return focus.

## 12. Implementation sequence and quota discipline

**Slice 0, targeted reconciliation:** git status, nearest AGENTS, current local navigation routes and actual capabilities; current local product docs compared to this spec. Verify installed skills rather than reinstall. Record a short mapping of differences. Resolve old visual blueprint conflict explicitly (this specification governs new experience; AGENTS engineering constraints remain).

**Slice 1, one design gate:** build shared shell and connected flagship journeys using real existing components and safe fixture adapters:
1. Role-adaptive Home (all three roles), My work Today → selected day → correction.
2. People list → employee inspector → access/policy/relationship contextual entry.
3. Inbox scoped queue → selected evidence → simulated per-entry decision.
4. Attendance Live → Records/Analytics with scoped filters.
Show populated and sparse states. Representative Home for all three roles, employee day/calendar, People, Inbox and Attendance previews, plus 390px personal and reviewer flow; light and dark representative. Review actual screenshots, not rendered markup alone. **Stop for a single visual/interaction approval.** Do not roll out settings before direction accepted. These workflows can be scoped to fixture-only conditional routes during gate, but no production authorization bypass or separate long-lived prototype. No real writes.

**Slice 2:** after approval, complete canonical route aliases, personal views, scoped inbox, People/Departments/Structure, Attendance/analytics, grouped Settings subviews and login branding. Retain existing forms or extract shared record actions; migrate by workflow rather than by folder. Remove obsolete nav/shell only after links and routes verified.

**Slice 3:** full functional/visual regression; preserve existing API docs; audit unused legacy styles and compatibility. Investigate security advisories separately with scoped dependency remediation, no `npm audit fix --force`; do not mix speculative infrastructure migrations into design. Baseline Vitest advisories and Swagger React peer warnings are historical and need current verification.

**Hydrogen operating mode:** High for first composition and difficult cross-module decisions, Medium for deterministic rollout; no parallel competing visual agents. Selectively read interface-design, frontend-design, impeccable, design-system; then shadcn/React patterns only when needed, playwright-cli/web-design-guidelines for verification. Use local Playwright CLI if found (Windows executable path can be resolved via Get-Command); use built-in browser only if necessary. No loading all 22 skills; no broad research repeats; targeted searches and diffs, no reading unchanged files. One concise handoff file if user approves repo changes later, no additional planning artifacts. Batch screenshots and test runs at meaningful checkpoints. Reasoning settings do not guarantee quota usage. Use a clean synthetic fixture with fixed clock/locale for repeatable screenshots; keep real credentials and session state out of Git.

## 13. Acceptance criteria and evidence checklist

### Product and navigation acceptance
- [ ] Employee can check in/out from Home or My work via one readily visible primary control, with known status and error feedback.
- [ ] From Today or Timesheets, select a day and initiate eligible correction without having to find another module; return to same date after cancel/save.
- [ ] Approver opens pending queue from Home in one navigation, sees evidence on selecting an item, can decide eligible entry without leaving chosen scope, then continue review.
- [ ] Admin opens employee from People search, reaches team/title, policy context, reporting relationships and access via that record, without navigating separate global pages; supported edits still work.
- [ ] Admin can move from Home signal to filtered Live, People or Inbox directly and back with context; report date and filters survive Back/reload.
- [ ] Settings grouped; no more than six admin primary destinations and no permanent list of eight configuration tables; legacy links retain access and permission semantics.
- [ ] All mapped prior functionality has a reachable destination; no fake controls or unsupported modules.
- [ ] Role-specific Home priorities differ meaningfully (personal work, decisions/team, org operations). No duplicated Live/Overview table or redundant summary of the same period.
- [ ] Both scope controls and visible counts agree with actual source; no invented organization exposure for Approver.

### Functional/contract regression (safe test accounts + intercepted writes)
- [ ] Signed-out protected routes redirect; Employee denied manager/admin routes, Approver denied admin routes; Admin self access preserved. Deep links cannot bypass gates. Password sign-in/profile/reload/sign out, callback route preserved; OAuth/cross-tab/expiry verified only if feasible, otherwise report.
- [ ] Check-in/out preflight denial, multi-session ordering, open/orphan sessions, failed write retry, PKT midnight using non-PKT browser timezone.
- [ ] Corrections: pair, checkout-only, invalid/future/out-of-window date, pending edit, concurrent stale state, per-entry mixed outcome, rejection scope independently checked.
- [ ] Team no-direct-report and empty queue; organization scoped queue; unauthorized read denied; only selected adapter fetches.
- [ ] Reports known zero vs missing vs partial, retry unavailable subset, bounded concurrency, date/team/search and CSV; no extra full summary fan-out from Home.
- [ ] Existing employee deactivation/edit, team/title management, policy override/bulk effective date and history writes, exception day mutation/invalidation, role assignments, relationship types and edges preserved.
- [ ] No production employee writes or credential exposure; use existing dedicated test accounts for reads and isolated mocks for mutations.

### Rendered quality and accessible interaction
- [ ] Capture actual running representative screens at desktop 1440px and 390px; check 320px narrow. Include sparse and populated fixtures, partial failure report, selected record and paired review. Do not expose real names/emails.
- [ ] Screens are individually appropriate to task, visually coherent together, gold/obsidian premium brand evident, hierarchy obvious without excessive ornament. No legacy mismatched UI in final scope.
- [ ] No page-wide horizontal overflow except intentional bounded tabular alternatives; content not clipped by rail, sticky footer or drawer. Keyboard navigation and focus restoration checked; charts/list alternatives and status text.
- [ ] Visual review with impeccable or equivalent: explicitly compare two renders of flagship screen after correcting actual defects. User approves direction before rollout. Automated screenshots don't prove taste.
- [ ] Before/after task walk-through record actual navigation steps for four journeys; no invented efficiency claims. Aim for reduced steps/context switches, not artificial click counting.
- [ ] Run targeted lint and tests during work; final npm test, tsc --noEmit, npm run build and full lint comparison. Preserve baseline 23 tests or equivalent verified updated coverage; disclose inherited lint failures and unverified hosted behavior. Report audit findings separately.
- [ ] Final handoff lists changed routes, preserved compatibility, actual verification, screenshots and unresolved issues. No commit/push unless explicitly authorized.

## 14. Hand this instruction to Hydrogen

> Read this Cohesance Product Experience Architecture specification as the current UX contract. Apply it to the current local enterprise-v2 branch; preserve user changes, existing business behavior and hosted authorization. Do only the targeted reconciliation and Slice 1 first. Build actual integrated, fixture-verified screens showing the new navigation, role-specific home experiences and four connected flagship journeys. Exercise creative freedom in the premium gold-obsidian identity and component choices; do not merely recolor or follow reference images literally. Use the acceptance criteria, not another planning report. Render with Playwright CLI, critique the compositions and stop at the specified unified visual/interaction gate. No production writes, deployment, commits or pushes. Load only necessary files and skills, reuse established integration logic, and keep progress concise. After approval continue Slice 2 and Slice 3 using the same specification.

## 15. Evidence and research references

Repository: [HRMS backup V1](https://github.com/abdullahmansoor321/HRMS/tree/backup/modernization-v1). Read-only sources consulted: [PRODUCT.md](https://github.com/abdullahmansoor321/HRMS/blob/backup/modernization-v1/docs/PRODUCT.md), [FRONTEND.md](https://github.com/abdullahmansoor321/HRMS/blob/backup/modernization-v1/docs/FRONTEND.md), [PROGRESS.md](https://github.com/abdullahmansoor321/HRMS/blob/backup/modernization-v1/docs/PROGRESS.md), root/frontend AGENTS, ApplicationShell and relevant employee/policy/reporting/role/exception/live/report hooks. The latest 18 screenshot files were reviewed locally as visual evidence; no production identities are reproduced here. V2 source not available from GitHub at review time; no new live authenticated tests performed.

Research consulted on 18 December 2026; apply the patterns, not their proprietary visual designs or unsupported functions:
- [NN/g — usability heuristics for complex applications](https://www.nngroup.com/articles/usability-heuristics-complex-applications/): visible recognition cues and reduced memory burden motivate contextual records and labeled actions.
- [SAP Fiori — flexible column layout](https://learning.sap.com/courses/developing-an-sap-fiori-elements-app-based-on-a-cap-odata-v4-service/configuring-the-flexible-column-layout_b5066855-aa7c-4943-a64b-64050ccfea75): concurrent list/detail supports People and Inbox; keep list context rather than forcing back-and-forth.
- [Carbon — data-table usage](https://v10.carbondesignsystem.com/components/data-table/usage/): toolbars and contextual selection actions inform People, reports and access management; selection does not authorize new bulk writes.
- [Deputy — approving timesheets](https://help.deputy.com/hc/en-au/articles/6997348381327-Approving-your-team-s-timesheets): evidence before decision and next-request workflow, adapted to existing per-entry correction semantics.
- [Personio — attendance data](https://support.personio.de/hc/en-us/articles/28580678827421-Review-your-attendance-data): period summaries and detailed time records inform My work. Do not import absent leave/payroll capabilities.
- [Keka — attendance dashboard](https://help.keka.com/hc/en-us/articles/39946713038609-Attendance-Dashboard-Overview): operational snapshots and drill-down inform Admin Home/Attendance; only Cohesance-supported metrics are permitted.
- [W3C — WCAG 2.2 focus not obscured](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum): sticky action regions must not conceal keyboard focus; target AA, do not claim compliance without testing.
- [Antigravity skills](https://antigravity.google/docs/skills/) and [Hydrogen model documentation](https://antigravity.google/docs/models/): existing workspace skills and selective usage; model setting choices are recommendations, not quota guarantees.

**Open verification questions, not blockers for design:** exact local V2 route names, true confirmed direct-report semantics for admin queue, current hosted permission outcomes, actual per-day aggregate coverage and graph relationship shape, current security advisories, and whether existing history supports organization-level reviewed requests. Use honest unavailable states or omit unsupported views until evidence resolves them. No changes to the repository or hosted services are part of this document.
