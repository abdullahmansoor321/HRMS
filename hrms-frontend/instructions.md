# COHESANCE — Enterprise HRMS Rebrand V2

Act as a principal enterprise product designer, UX architect and senior frontend design engineer capable of building premium, commercially mature enterprise SaaS products.

Your assignment is to completely rebrand and refine the existing HRMS into **Cohesance — a premium enterprise workforce management platform**.

Work directly on the existing application. This is an implementation task, not a research, discovery or planning assignment.

## 1. Project context

The current branch is `redesign/enterprise-v2`, derived from `backup/modernization-v1`.

V1 contains valuable engineering and functional improvements, but its UI/UX implementation is rejected.

Its problems extend far beyond colors and styling:

- Poor component selection and placement.
- Weak information architecture.
- Unintelligent utilization of available screen space.
- Sparse and insufficiently useful screens.
- Inadequate role-specific dashboards.
- Poor content hierarchy and organization.
- Repetitive, generic component compositions.
- Inconsistent legacy interfaces.
- Unconvincing enterprise product identity.

Do not preserve the existing visual direction.

Preserve what the application does, but completely reconsider how the application presents it.

## 2. Primary objectives

Deliver a genuinely premium enterprise HRMS characterized by:

- A distinctive, sophisticated gold-and-black brand identity.
- Content-rich, useful, role-specific dashboards.
- Intelligent component selection and spatial composition.
- Excellent information architecture and user journeys.
- Mature enterprise data presentation.
- Efficient operational workflows.
- Consistent, accessible and responsive interfaces.
- Reusable, maintainable frontend architecture.
- Zero unnecessary AI-generated design patterns.

The result must look like a deliberately designed commercial product, not an AI-generated administration template.

## 3. Repository and environment

The environment is already prepared.

- Next.js 16.5.3.
- React 19.2.0.
- Existing environment configuration.
- Development server at http://localhost:3000.
- Playwright CLI 0.1.26 installed.
- All 23 existing automated tests passing.
- TypeScript baseline passing.

Read the root and frontend `AGENTS.md` files.

Consult relevant portions of:

- `docs/PRODUCT.md`
- `docs/FRONTEND.md`
- `docs/PROGRESS.md`

Use these as established product and engineering knowledge.

Previous visual specifications are superseded.

Do not repeat repository-wide discovery, architecture audits or modernization planning.

The hosted Supabase backend is authoritative. Local backend files are reference-only.

Do not modify deployed functions, database schemas, RLS policies, authentication contracts or production data.

## 4. Brand identity — Cohesance

Rebrand the product as:

**Cohesance**
Workforce Management

Establish an extremely premium, gold-forward, dark enterprise visual identity.

The intended character is:

- Obsidian black.
- Rich, warm gold.
- Refined graphite surfaces.
- Champagne highlights.
- Warm ivory typography.
- Sophisticated bronze undertones.
- Precise, confident and understated visual craftsmanship.

Suggested starting palette:

- Obsidian: `#0B0B0D`
- Graphite: `#161619`
- Elevated surface: `#20201E`
- Signature gold: `#D4AF37`
- Champagne gold: `#E8C46A`
- Deep bronze: `#927022`
- Warm ivory: `#F5F1E8`

These values are a starting direction, not rigid constraints. Refine them for accessibility, visual hierarchy and actual rendered quality.

Gold must be a prominent, recognizable brand characteristic, not an occasional accent.

Use it deliberately across navigation, branding, primary actions, selected states, significant metrics, data visualizations and meaningful interaction details.

Avoid reducing the design to a generic black dashboard with yellow buttons.

Develop a distinctive, bespoke brand identity for Cohesance that reflects its positioning as a premium enterprise workforce management platform.

Exercise creative freedom in designing the wordmark, visual identity, brand mark, typography, color relationships, iconography and supporting visual language.

The dominant aesthetic preference is rich gold and obsidian black, expressed through sophisticated, contemporary design craftsmanship.

Do not default to generic SaaS branding, conventional dashboard aesthetics or predictable AI-generated design patterns.

The supplied reference images and suggested palette communicate aesthetic preferences, not mandatory design specifications. You are encouraged to explore, reinterpret and surpass them.

Make original, intentional design decisions that give Cohesance a recognizable identity of its own.

Dark mode is the primary brand experience.

Maintain a coherent white-and-gold light theme through the same semantic design system.

## 5. Attached visual references

The attached Cohesance reference images demonstrate the desired direction across:

- Employee overview.
- Workforce analytics.
- People directory and employee details.
- Approval and review workspace.

Study their:

- Gold-to-black visual balance.
- Brand character.
- Typography.
- Content density.
- Navigation.
- Spatial composition.
- Data presentation.
- Workflow-specific layouts.

These images are inspiration, not implementation specifications.

Do not reproduce them pixel-for-pixel.

Do not copy illustrative data, unsupported features, inaccurate calculations, role-inappropriate navigation or unnecessary components.

Some references contain illustrative leave management, expense requests, break controls and other capabilities that may not exist in the current product. Do not implement those unless supported by verified existing contracts.

Improve upon the references through actual product design judgment.

The final product must be more refined, coherent, functional and visually sophisticated than the reference images.

## 6. Mandatory component, content and spatial redesign

Existing component boundaries, layouts, placement and content organization are not design constraints.

You are explicitly authorized to:

- Replace inappropriate components.
- Reorganize complete page layouts.
- Combine, split, relocate or remove redundant UI elements.
- Redesign navigation and frontend component boundaries.
- Reconsider user journeys and action placement.
- Surface useful existing data that is currently underutilized.
- Introduce appropriate charts, tables, timelines, calendars, drawers, contextual panels and master-detail interfaces.
- Use different compositions for different workflows.

Preserve functionality and business semantics, not their current visual representation.

For every major screen, determine:

1. What is the user's primary objective?
2. What information is immediately necessary?
3. What information deserves visual prominence?
4. Which component is most appropriate?
5. Where should that component be positioned?
6. Which information should be progressively disclosed?
7. What existing useful data is missing from the interface?
8. Which elements are redundant or disproportionately large?

Do not simply recolor or restyle V1.

Do not mechanically reuse its cards, page structures or component arrangements.

Every significant component must justify its existence, content, size, placement and interaction behavior.

## 7. Anti-AI-slop requirements

Treat these as strict design quality requirements.

Avoid:

- Repetitive grids of identical cards.
- Excessive rounded containers.
- Generic dashboard templates.
- Oversized headings and clocks.
- Large areas of meaningless whitespace.
- Decorative icons without functional purpose.
- Excessive pills and badges.
- Nested cards and unnecessary borders.
- Gratuitous gradients, glowing effects and glassmorphism.
- Artificially luxurious styling that compromises usability.
- Identical layouts across unrelated workflows.
- Generic explanatory subtitles beneath every heading.
- Charts that exist only for decoration.
- Fake metrics and unsupported actions.
- Redundant summaries displaying the same information.
- Unnecessary animation.
- Placeholder content in completed production screens.

Premium means excellent composition, typography, spacing, hierarchy, interaction quality, material contrast and product coherence.

Do not confuse minimalism with emptiness or content richness with clutter.

Use sophisticated typography, precise alignment, controlled visual contrast, intentional density and restrained details.

## 8. Product design references

Use the following established products as design intelligence:

- Keka: attendance intelligence and workforce management.
- Personio: employee self-service and information architecture.
- Deputy: operational attendance and approval workflows.
- HiBob: HR product identity.
- Rippling: scalable workforce administration.
- Attio: enterprise data tables and record details.
- Linear: interaction polish and visual consistency.

Useful implementation resources:

- https://ui.shadcn.com/blocks/dashboard
- https://www.tremor.so/
- https://tanstack.com/table/latest
- https://carbondesignsystem.com/components/data-table/usage/
- https://github.com/frappe/hrms
- https://github.com/satnaing/shadcn-admin

Do not conduct another exhaustive competitive research exercise.

Consult specific references only when they resolve an actual design or implementation decision.

Do not copy proprietary interfaces.

## 9. Application shell and navigation

Replace the current horizontal navigation, oversized dropdowns and overlapping contextual navigation.

Establish a premium, collapsible, role-aware sidebar with intelligently grouped destinations.

Potential navigation structure:

- Overview
- Personal workspace
  - My Attendance
  - Timesheets
  - My Requests
- Team workspace
  - Team Attendance
  - Approvals
- Workforce
  - People Directory
  - Live Attendance
  - Reports
- Administration
  - Organization
  - Attendance Policies
  - Roles and Access
  - Other supported configuration

Refine the structure according to actual product behavior.

Only expose destinations appropriate to the authenticated user's role.

Use contextual breadcrumbs, meaningful page headers, compact toolbars and appropriate account controls.

Do not implement nonfunctional global search, notification controls or decorative actions.

Preserve existing routes and compatibility redirects where appropriate.

## 10. Genuine role-specific dashboards

Create real overview dashboards rather than redirecting users immediately into isolated attendance or management screens.

The three roles must share the same design language while having distinctly different information priorities.

### Employee overview

Build a personalized employee workspace with:

- Current attendance status.
- Prominent, contextual check-in/out action.
- Worked versus required hours.
- Applicable core working hours.
- Today's attendance sessions.
- Weekly attendance visualization.
- Monthly attendance summary.
- Recent correction requests and outcomes.
- Relevant attendance exceptions.
- Convenient access to detailed attendance history.

Use compact attendance controls instead of allowing a clock or single action to dominate the screen.

Make the dashboard useful before check-in, during active attendance and after check-out.

### Approver overview

Build a managerial workspace focused on team visibility and decisions:

- Assigned employee counts.
- Team attendance indicators.
- Pending correction requests.
- Actionable attendance exceptions.
- Supported team attendance trends.
- Employee-level attendance visibility.
- Prioritized review tasks.
- Compact access to personal attendance.

Prioritize decisions and team oversight rather than reproducing the Employee dashboard with additional cards.

### Admin overview

Build an organization-wide workforce command center with:

- Active workforce.
- Recorded attendance.
- Current open attendance sessions.
- Pending review workload.
- Supported team-level attendance breakdowns.
- Attendance trends.
- Operational issues requiring attention.
- Recent workforce activity.
- Contextual access to reporting and administration.

Use meaningful dashboard compositions, analytical summaries and operational views.

Do not invent statistics to fill space.

Every metric must be backed by existing data or a documented, valid derivation.

Distinguish missing data from zero values. Do not interpret unrecorded attendance as confirmed absence.

Avoid expensive, unnecessary API fan-out for dashboard metrics.

## 11. Rebrand all major workflows

Apply the Cohesance identity consistently across the complete product.

### Personal attendance and timesheets

Create a purpose-built attendance experience with:

- Clear session timelines.
- Compact date navigation.
- Worked-hours summaries.
- Appropriate calendar or table views.
- Meaningful attendance indicators.
- Expandable daily details.
- Contextual correction actions.

### Correction requests and approvals

Create an efficient master-detail review workspace.

Prioritize:

- Searchable and filterable queues.
- Employee context.
- Original attendance evidence.
- Proposed corrections.
- Request reasons.
- Clear comparison between existing and requested entries.
- Approval and rejection decisions.
- Per-entry outcomes.
- Partial-failure handling.
- Relevant retry behavior.

Preserve existing authorization and approval semantics.

Do not approve requests through oversimplified actions that hide essential evidence.

### People directory

Create a sophisticated enterprise data workspace with:

- Search.
- Relevant filters.
- Meaningful columns.
- Compact, readable rows.
- Appropriate sorting.
- Contextual actions.
- Employee detail panels or dedicated detail views.
- Existing supported employee management operations.

Do not force repetitive employee cards where a table is more useful.

### Live attendance and team attendance

Design operational monitoring workspaces that communicate current attendance state, supported exceptions and employee-level details clearly.

Use meaningful filters and efficient information density.

### Reports and analytics

Design analytical workspaces with:

- Appropriate date-range controls.
- Meaningful summaries.
- Useful charts.
- Employee and team breakdowns.
- Accessible data tables.
- Accurate calculations.
- Existing CSV export behavior.

Do not duplicate the overview dashboard.

### Administration

Rebrand all existing configuration workflows, including:

- Teams.
- Job titles.
- Attendance policies.
- Exception days.
- Roles.
- Role assignments.
- Relationship types.
- Reporting relationships.

Use appropriate enterprise configuration patterns.

Do not apply the same generic CRUD composition to every administrative workflow.

### Authentication

Create a distinctive, premium Cohesance authentication experience.

Preserve existing password authentication, OAuth behavior, session management and protected-route logic.

## 12. Technology and engineering

The existing frontend stack is not a limitation.

Retain valuable V1 improvements, including:

- Shared hooks.
- Dedicated routes.
- PKT date handling.
- Reporting utilities.
- Request grouping.
- Per-entry approval handling.
- Existing automated tests.
- Query caching and bounded data fetching.

Evaluate TanStack Table, Recharts and appropriate shadcn primitives when they solve real requirements.

Introduce, replace or remove frontend libraries only when justified by product quality, performance or maintainability.

Do not perform a full framework rewrite without a demonstrated need.

Extract reusable design tokens and components as actual patterns emerge.

Avoid monolithic components, duplicate styling, excessive abstractions and unnecessary dependencies.

Preserve accessibility and keyboard interaction.

## 13. Skills and agentic environment

The repository already contains project-level skills under `.agents/skills`.

Use existing skills selectively.

For visual composition and brand:

- interface-design
- frontend-design
- impeccable
- design-system
- brand
- ui-ux-pro-max

For implementation:

- shadcn
- ui-styling
- vercel-composition-patterns
- vercel-react-best-practices

For verification:

- playwright-cli
- web-design-guidelines
- verification-before-completion

Load only skills relevant to the immediate task.

Do not reinstall skills, recreate agent infrastructure or read every available skill.

Use design skills to improve actual rendered results, not merely to mention them in completion reports.

## 14. Execution sequence

Work directly on the existing application.

Do not create a separate prototype application.

### Phase A — Establish the visual foundation

Implement:

- Cohesance branding.
- Semantic design tokens.
- Typography and visual hierarchy.
- Shared application shell.
- Core interaction patterns.
- Primary dark theme and coherent light theme.

### Phase B — Implement the three dashboards

Build the Employee, Approver and Admin overview experiences.

Use real supported data and controlled synthetic fixtures for visual verification.

Inspect actual rendered screens.

Perform a deliberate design critique and refinement pass.

Capture the three dashboards and shared shell.

This is the only mandatory visual approval checkpoint.

Stop here for my visual approval before propagating the design throughout the remaining workflows.

### Phase C — Product-wide rollout

After approval, continue in the same session using the established design system.

Rebrand the remaining attendance, requests, approvals, directory, reporting, administration and authentication workflows.

Do not repeat discovery or visual direction planning.

### Phase D — Final verification

Perform focused functional, visual, responsive and technical regression checks.

Remove obsolete visual components and unused styling only after verifying they are no longer required.

## 15. Speed, token and quota efficiency

This section is mandatory.

We have already invested substantial effort in repository preparation, product discovery, architecture and agent tooling.

Do not repeat that work.

Follow these operating rules:

- Read repository instructions once.
- Use targeted file searches rather than exhaustive directory traversal.
- Read only relevant sections of large documents and source files.
- Do not load all project skills into context.
- Do not create another comprehensive audit, blueprint or roadmap.
- Do not generate lengthy intermediate explanations.
- Prefer implementation over discussion.
- Reuse established components and logic where suitable.
- Batch related changes.
- Use focused diffs rather than repeatedly reading entire files.
- Avoid repeatedly inspecting unchanged files.
- Avoid redundant tool calls and browser sessions.
- Do not repeatedly research the same design patterns.
- Do not spawn unnecessary subagents or parallel research workflows.
- Do not run the full build and test suite after every minor visual change.
- Use targeted verification during implementation.
- Run comprehensive checks at meaningful milestones.
- Do not pursue unrelated technical cleanup.
- Keep one concise progress record containing completed work, decisions, remaining work and verification status.
- If context becomes constrained, resume from that record rather than rediscovering the repository.

Use Playwright CLI for screenshots and browser verification.

Prefer focused screenshots at 1440px desktop and 390px mobile widths.

Avoid repeated computer-use sessions and unnecessary screenshots.

Do not sacrifice design quality for speed. Eliminate redundant work instead.

## 16. Security and technical baseline

The current npm audit reports vulnerabilities in the Vitest dependency tree involving `@vitest/mocker` and `tinypool`.

The audit suggests Vitest 5.1.2 as a remediation.

Treat this as a bounded technical task during final verification.

Check compatibility and perform a targeted remediation while preserving test behavior.

Do not run `npm audit fix --force`.

Existing Swagger UI peer dependency warnings are known. Do not downgrade React or remove interactive API documentation merely to suppress warnings.

Do not undertake unrelated middleware or infrastructure migrations.

## 17. Verification requirements

Use the existing designated Employee, Approver and Admin test accounts through normal authentication.

Verify:

- Correct role-specific navigation.
- Protected-route behavior.
- No unauthorized data exposure.
- Attendance interactions.
- Correction request behavior.
- Approval semantics.
- Reporting accuracy.
- Responsive layouts.
- Keyboard accessibility.
- Contrast and focus visibility.
- Loading, empty and error states.
- TypeScript.
- Existing and relevant new tests.
- Production build.
- No new lint regressions.

Use isolated synthetic fixtures or intercepted requests for mutation testing.

Do not modify real employee attendance or organizational configuration.

Do not expose credentials or real employee information in screenshots.

Passing tests and successful compilation are necessary but insufficient.

The visual result must be deliberately inspected and refined.

## 18. Working constraints

- Work autonomously within the defined scope.
- Do not ask me to repeat established objectives.
- Do not preserve rejected visual decisions.
- Do not blindly reproduce the attached images.
- Do not invent unsupported product capabilities.
- Do not modify the deployed backend.
- Do not commit or push without approval.
- Report genuine blockers concisely.
- Make reasonable design decisions independently.
- Stop only at the specified visual checkpoint or when genuinely blocked.

## Final success criterion

Cohesance must feel like a distinctive, sophisticated, commercially viable enterprise workforce management product.

It must demonstrate intelligent component selection, useful content, excellent spatial composition, efficient workflows and an unmistakably premium gold-and-obsidian identity.

A recolored version of V1 is unacceptable.

A generic AI-generated dashboard is unacceptable.

Another lengthy planning document is unacceptable.

Begin implementation immediately.