# Frontend instructions

Follow the [repository instructions](../AGENTS.md). Use the [frontend source map](../docs/FRONTEND.md) for implementation details and the [product workflows](../docs/PRODUCT.md) for behavior to preserve.

## Work within existing boundaries

- Keep route composition in `app/` and reusable primitives in `components/ui/`. Check `components/dashboard/` for the shared personal composition and admin/approver review queue before extracting UI. Use the `@/` alias for app-local imports. Preserve controlled props, `asChild` behavior, form submission, and focus behavior when replacing markup.
- Style shared UI with the semantic Tailwind utilities mapped in [`app/globals.css`](app/globals.css), including surface, foreground, muted, border, ring, and destructive roles. Use [`cn`](lib/utils.ts) and existing CVA variants. Check light and dark token definitions before changing a shared primitive. Avoid spreading hard-coded feature colors or introducing a new palette, type system, or theme without an approved direction.
- Keep server data and mutations in TanStack Query and identity in `AuthContext`. Colocate transient form and dialog state. Follow the approved [route and query design](../docs/MODERNIZATION-BLUEPRINT.md) when migrating screens. Trace existing Edge payloads, table operations, query scopes and invalidation before changing either path.
- Keep session and profile handling, route guards, and server-side permissions intact. Visibility in the UI is separate from authorization. Preserve database RLS and handler checks, especially self access, organization-wide admin access, and attendance reporting scopes. Use `parsePKT`, `getPKTNow`, and `toPKT` according to their purposes in [`lib/utils.ts`](lib/utils.ts). Verify the timestamp representation at the API boundary.

## Modernization and verification

- Organize screens around role-specific tasks. Make the next action, status, and ownership easy to find. Consolidate repeated shell and workflow patterns where their contracts align. Remove redundant copy and decorative clutter after checking what information each role needs. Build a distinctive enterprise system through approved semantic tokens and consistent interaction patterns.
- Migrate small, working slices. Preserve route entry points, form validation, mutation feedback, and loading, empty, error, pending, and disabled states. Keep workflow and permission changes independently reviewable.
- Test keyboard navigation, visible focus, accessible names for icon controls, dialog entry and focus restoration, labeled fields, and status cues beyond color. Check mobile menu behavior, narrow-screen forms, dense tables and their overflow, and desktop keyboard interactions.
- Run the applicable [lint, type, and build checks](../AGENTS.md#development-and-verification). For changed flows, smoke-test the affected roles and denied access with test accounts. Include date boundaries or post-mutation refresh when those behaviors are involved.
- Check the installed Next.js version and local framework guides when changing framework conventions. Next commands can regenerate agent guidance and `next-env.d.ts`. Review these diffs separately from feature edits.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
