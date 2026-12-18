# HRMS modernization blueprint

**Recommended direction:** ARY Tech Attendance, a working record of each Pakistan attendance day. Put the next decision beside its evidence: the current session for an employee, proposed versus recorded events for a reviewer, and an explicitly scoped data table for an admin. Use the existing approved ARY Tech mark when available. “Attendance” is a proposed product descriptor pending brand approval.

## Information architecture and migration map

Use one authenticated shell with **Personal**, **Team**, and **Organization** workspaces. Display only authorized destinations. An approver gets Personal and Team. An admin gets Personal and Organization plus the existing relationship-scoped Team Attendance roster from the Approver route. An admin's queue scope can differ from that roster. Keep both existing queue entry points until verifying effective Admin visibility and decisions, then link Admins to the Organization queue if parity holds. Make scope explicit in the workspace label and within views. An Employee needs no workspace switcher. Put identity and sign-out in one account menu.

Default landings after migration are **Today** for Employee, **Review requests** for Approver, and **Live attendance** for Admin. The highest-role precedence remains Admin → Approver → Employee. Personal → Today stays one click away for managers. Keep today’s punch in the Personal workspace, with no global cross-scope mutation control.

| Current screen | Target path and boundary |
| --- | --- |
| Login, callback and role resolver | Preserve `/login`, `/auth/callback`, `/dashboard` and `/`. Explicit no-profile, no-role, denied and recoverable error states. Honor only validated local return paths after role checks. |
| My Attendance, My History, My Requests across all roles | `/attendance/today`, `/attendance/history`, `/attendance/requests`. Today owns the current action and sessions, and links to history where date filters and month-to-date context live. Request list owns submission, status and pending edits. Also expose “Request a correction” from Today and relevant History details. |
| Approver Pending Requests and Team Attendance | `/team/requests`, `/team/attendance`. Review is a scoped queue with request details and decisions. Team Attendance owns date/search, member totals and link to member attendance detail. |
| Admin Live Feed, Pending Requests, Org Summary | `/organization/live`, `/organization/requests`, `/organization/reports/attendance`. Live shows presence, team roll-ups and recent events. Reports hold policy-based range results, filter/export controls and an employee drill-down. Organization queue retains its existing data source and handler permissions. |
| All Employees, Teams, Job Titles | `/organization/people`, plus `/organization/settings/teams` and `/organization/settings/job-titles`. People owns employee lifecycle and current assignments. |
| Attendance Policies, Exception Days | `/organization/settings/policies` and `/organization/settings/exception-days`. Group under Attendance rules. Keep effective dates, default policy, assignment side effects and exception semantics visible. |
| Roles, Assign Roles, Relationship Types, Org Structure | `/organization/settings/roles`, `/organization/settings/role-assignments`, `/organization/settings/relationship-types`, `/organization/settings/reporting-relationships`. Group under Access and reporting. Keep the four tasks individually addressable. |
| API docs and raw specification | Preserve `/api-docs` and `/openapi.json` during migration. A change to audience or interactive docs requires separate approval. |

Introduce routes under a shared `app/(workspace)/layout.tsx` with segment guards. Keep `/employee`, `/approver` and `/admin` functional during migration and turn each into a guarded compatibility entry when its workspace is ready. Use stable IDs for detail links within the corresponding scoped list. Store validated inclusive PKT `from`/`to` and `team` IDs in the URL. Keep name/email search, request reasons, form drafts and profile data out of URLs. Use history entries for navigation and explicit filter application, and preserve filters during drill-down and return. Reject invalid IDs, show direct denials and keep sensitive labels behind authorization.

**Review flow.** Select a request to inspect employee, proposed event time, reason and relevant recorded events if the reviewer can read them. Clearly label the time basis. Offer single-entry actions alongside the existing paired flow. For paired approval, complete the check-in before the check-out and show each result. Revalidate on return to the list and leave the failed entry visible when only one succeeds. Confirm rejection with the affected entries visible. Carry the employee’s reviewed-request cue into Personal, scoped to identity.

**Approval decisions.** Approve the brand descriptor and visual system, managerial landing changes, route map, moving month-to-date context into History, the per-entry confirmation and partial outcome design, and neutral labels for inferred absences. Confirm partial CSV handling with reporting owners. Proposed default is to disable the normal export while any included row is unavailable and offer a scoped retry. Confirm removal of duplicated banners, unsupported snapshot counters, automatic ticker motion and the unverified rejection notification claim. Broader queue scopes, leave/payroll/recruitment and new hosted endpoints sit outside this blueprint.

## Visual system

The visual language comes from timestamps, paired punches, PKT cutoffs, core hours, exceptions and reviewer decisions. Today uses an ink-blue masthead and a light work surface. Its signature is a work log with connected check-in and check-out marks, aligned timestamps and one duration per session. An open session uses a dashed connector and a written status, while an incomplete pair identifies the missing punch. Reuse the paired-punch structure beside a correction when that workspace is migrated.

The refinement explored a vertical rail with a horizontal time strip and a compact masthead with a paired work log. The latter makes room for recorded events and preserves their reading order when the page stacks. The date and punch control share the first row, with the PKT clock, status and next action grouped together. The work log leads below it. The adjacent daily-hours column pairs worked time with the required target and visually separates the configured core window.

| Element | Today and shared-shell specification |
| --- | --- |
| Color and surfaces | Scoped roles in [global CSS](../hrms-frontend/app/globals.css) use masthead `#192642`, canvas `#F8F9FC`, ledger `#FFFFFF`, ink `#17233A`, muted text `#505D75`, rules `#D8DFEA`, action `#244AA5` with white text and focus `#365EC4`. Stronger boundaries use `#67758F`. Use 1px rules, 6px controls and 8px ledgers. Keep shadows to overlays. The existing ARY Tech wordmark is monochrome in the masthead. |
| Typography and spacing | Inter for labels, headings and duration totals. JetBrains Mono for the clock and recorded time-of-day marks. Use tabular numerals in clock values and comparisons. Today is 32px on small screens and 42px on larger screens. Section titles are 18px, metadata 12px and ledger rows 14px. Share a 1120px outer width between masthead and content and use 16–32px content gutters. |
| Status and actions | Keep the current status and check-in or check-out action adjacent. Completed pairs have a filled check-in mark and outlined check-out with a solid connector. Open pairs have a dashed connector, written state and pale green tint. Missing check-out keeps an explicit incomplete label. Use green `#165A52` on pale green, ochre `#704607` for warnings and `#8B2B30` for destructive actions. Keep loading, unavailable and retry messages adjacent to the affected data or action. |
| Tables and forms | Left-align names and statuses, right-align time totals, label units, retain headers and show transfer of scope/date to exports. Start with 44px rows and allow taller rows for wrapping. One toolbar groups date/team/search, result count and export. Add keyboard-operable row links, not click-only rows. Use labeled form fields, concise instructions at the field, errors with programmatic associations and named dialogs with focus return. |
| Responsive, accessibility and motion | Desktop masthead links appear at 1024px with a labeled account menu. Smaller layouts use the existing keyboard-accessible navigation drawer. The work log and hours column stack below 768px. Keep the punch action beside its status on narrow screens. Reflow at 320px, use 44px targets, show focus and announce status changes. Aim for 4.5:1 regular text and 3:1 meaningful controls and focus. Honor reduced motion. [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/) |
| Hours and required time | Pair actual worked hours with a positive required target and render native progress with numeric values and remaining time. Preserve a reported zero and omit target progress when required hours are zero. The daily handler returns zero for a weekday with no punches and may still return configured core hours. Explain that state without labeling it approved leave. Treat core hours as a configured time window and trim seconds for display. [Daily summary handler](../backend/summary-daily/index.ts) |

### Reference patterns

- Apply Linear’s navigation restraint and Raycast’s compact treatment of controls to the Today masthead and account menu. [Linear design refresh](https://linear.app/now/behind-the-latest-design-refresh) · [Raycast design update](https://www.raycast.com/blog/a-fresh-look-and-feel)
- Use the separation between aggregate figures and itemized records in Stripe’s balance report for daily hours and the work log. Use Deputy’s distinction between recorded starts, ends and in-progress work to inform the punch marks. [Stripe balance summary](https://docs.stripe.com/reports/balance) · [Deputy timesheets](https://help.deputy.com/hc/en-au/articles/17638531661967-Understanding-Timesheets)
- Carbon groups search, filters and actions in a table toolbar and treats table density as a deliberate choice. Use that organization for team and organization reports. [Carbon data table guidelines](https://www.carbondesignsystem.com/building-blocks/core/components/data-table/guidelines)

### Annotated wireframes

Illustrative fixtures. Each composition becomes a single content column on mobile, with the current primary action ahead of secondary information.

```text
ARY Tech Attendance            Today  History  Requests     Account
Today                                                [15:42 PKT]
Thursday, 17 December                       Checked in [Check out]
──────────────────────────────────────────────────────────────────
Work log                      Request a correction    Daily hours
09:12  ● Checked in                       2h 18m      4h 3m worked
11:30  ○ Checked out                                  8h required
                                                       [progress]
13:57  ● Checked in                       1h 45m      Core hours
       ◌ Session open                    So far       10:00–15:00

APPROVER   ARY Tech Attendance  [Team ▾]               Account
Team       Review requests · Direct reports                   [1]
  Review   Employee   Date     Entry        Selected request  [2]
  Team     Person A   16 Dec   Check-out    Proposed 17:45 PKT
           Person B   15 Dec   Check-in     Recorded 09:05 in
                                            Reason …
                                            [Reject] [Approve] [3]

ADMIN      ARY Tech Attendance  [Organization ▾]       Account
Org        Attendance report                                   [1]
  Live     [PKT date range] [Team] [Search]       [Export CSV]  [2]
  Review   24 employees · 1 result unavailable   [Retry]
  Reports  Employee       Worked   Required   Viol.    Details [3]
  People   Person A       39h 30m  40h        0h       [Open]
  Settings Person B       Unavailable                 [Retry]
```

- **Employee.** The date frames the day, the action stays beside the recorded status, and paired punches remain the primary evidence. Daily hours move below the work log on narrow screens.
- **Approver.** [1] scope is visible even if switching roles. [2] select a queue row to view decision evidence. [3] per-entry pending/result is inline. On narrow screens detail becomes its own navigable view.
- **Admin.** [1] reports are distinct from live operations. [2] filter scope applies to the list, details and export, with coverage stated. [3] open individual history without losing report context.

## Technology decisions

| Foundation | Decision and trade-off |
| --- | --- |
| Next.js App Router, React, strict TypeScript | **Keep.** Already provides cookie-aware routes, layouts and links. Move only thin composition and guard boundaries into route layouts. A router/framework switch would add OAuth, SSR and deployment verification with little product gain. Track the Next middleware-to-Proxy deprecation separately from the callback fix. [Next.js Proxy](https://nextjs.org/docs/app/api-reference/file-conventions/proxy) |
| Local shadcn-style Radix, Tailwind 4, CSS variables, CVA, Lucide | **Keep and retheme.** Existing checked-in primitives expose the needed interactions and give direct control of styling and bundle adoption. Preserve keyboard/focus semantics and check React 19 peers on lockfile changes. Own copied source and document variant contracts. [shadcn/ui](https://ui.shadcn.com/docs) |
| Base UI and React Aria | **Defer adoption.** Both offer composable unstyled primitives. Base UI would replace working Radix control contracts and require focus/SSR regression coverage. React Aria is a strong candidate for complex date, internationalization or selection requirements if a real keyboard or input gap survives the slice. Use a targeted replacement if justified by tests. [Base UI](https://base-ui.com/react/overview/about) · [React Aria](https://react-aria.adobe.com/) |
| Mantine, MUI, Ant Design | **Defer adoption.** Mantine provides a coherent form/theme ecosystem, MUI a Material suite and grid ecosystem, and Ant Design dense admin patterns. Each adds theming, client/provider and integration work during coexistence. MUI grid licensing/feature tiers would need review. Verify actual React/Next peers, hydration, keyboard behavior, transitive advisories and route JS budgets before adopting any suite. [Mantine](https://mantine.dev/getting-started/) · [MUI](https://mui.com/material-ui/getting-started/) · [Ant Design](https://ant.design/docs/react/introduce/) |
| TanStack Query, Supabase JS/SSR | **Keep.** Scope caches to identity and filters, centralize per-feature queries, preserve RLS and bearer auth. Moving state to bespoke hooks or server actions would require a new refresh/invalidation model and would leave hosted fan-out unresolved. |
| Forms and runtime validation | **Keep** native form submission and controlled widgets for small forms. **Introduce** targeted boundary validation for URLs, date inputs and high-risk DTOs using small typed parsers. Revisit React Hook Form and schema validation if policy/employee flows show enough repeated cross-field state to warrant them. |
| Tables, URL, date and motion | **Keep** semantic tables, date-fns, DayPicker and CSS motion. **Introduce** Next route params/search params and an explicit PKT calendar-date utility backed by fixture tests. Consider TanStack Table when shared sorting/pagination behavior is needed, and virtualization only after profiling a representative roster and testing keyboard use. A rendered-row optimization alone leaves network cost intact. |
| API reference | **Replace** Swagger React with a static read-only OpenAPI reference if owners confirm interactive testing is dispensable. Preserve discoverability and `/openapi.json`, verify examples and current contracts, then **remove** `swagger-ui-react` and unneeded Swagger-specific types/styles. Otherwise address the peer constraint in an isolated compatible docs viewer migration. |
| Regression tooling | **Introduce** Playwright Test plus axe for critical route/access/focus checks, and Vitest for date, mapping, validation and targeted hook integration when the test baseline is authorized. Put synthetic tests alongside the feature and test official dependency compatibility before lockfile changes. |

## Architecture and data behavior

- **Composition.** Use plain route layouts with content slots and role-scoped children. Extract existing `SelfDashboard` sections as feature views and build from `DashboardHeader`, `PendingRequestsSection` and the attendance blocks. Retire redundant banners with migrated routes. Let route files compose and guard. Keep `components/ui` for primitives. Organize migrated views, query options, DTO adapters and tests by attendance, corrections, reporting and management. Leave legacy hooks at their current entry points until their last caller moves.
- **Authentication.** One auth owner consumes session events synchronously and schedules profile reads outside the callback. Choose one bootstrap source and deduplicate by identity. Validate session transitions, separate missing employee, no roles, denied and network error, and cancel or ignore stale completions on identity change. Clear scoped query data on logout or account switch and refresh role scope on an agreed cadence. Prefer SDK refresh after verifying focus, expiry and simultaneous requests, then remove duplicate manual refresh paths incrementally. Keep callback cookie exchange isolated. Recheck actual Edge/RLS access independently of UI gates.
- **Remote data.** [Current operation and permission map](FRONTEND.md#data-and-authorization). Use feature API functions to type request/response and normalize errors while preserving bearer/RLS and error codes. Model day strings, PKT wall timestamps and UTC instants separately. Validate required daily fields including `core_hours_info` and session `hours`/`is_orphan` before rendering and model unavailable fields explicitly. Never recompute policy, review authorization or authoritative session eligibility from presentation state.
- **Query keys and invalidation.** Use forms like `['attendance', viewerId, employeeId, 'day', pktDate]`, `['requests', viewerId, scope, 'pending']`, `['reports', viewerId, scope, employeeId, from, to]`. Dependents stay disabled until identity and scope resolve. Attendance writes invalidate events, daily/range and affected snapshots. Corrections invalidate personal requests, queue and relevant attendance on decision. Policy, exception, scope and people writes invalidate affected reports, directories and memberships. Cross-user freshness needs focus/polling and verified role changes. Start by preserving useful live polling. Measure deduplicated personal reads and keep queue polling visible-only. For reports, bound concurrency, cancel superseded reads, reuse policy results by employee/range and prefer filter, focus or explicit refresh over polling the full organization.
- **Partial data and concurrency.** Keep loaded rows with refresh timestamp or stale status. Display missing results with explicit retry and result coverage. Render genuine zero only for successful results. Do not retry attendance or decisions automatically after an ambiguous write. Reconcile PENDING/decided and events by ID first. Disable repeated submissions per item, and keep successful components mounted after partial failure. Hosted transactions and atomicity are owned separately.
- **PKT.** Derive “today”, request windows and inclusive report dates in `Asia/Karachi` from a server time anchor where available. Use browser-local `Date` only in picker/display adapters. At reads, use the stored column’s confirmed representation and an inclusive midnight/exclusive next-midnight interval for day events. Keep offset-bearing instants distinct from offset-less wall time in responses and storage. Derive the timer baseline from the recorded successful event. Verify midnight rollover, range boundaries and overnight/orphan behavior before changing live queries.
