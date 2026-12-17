# Frontend instructions

Follow the [repository instructions](../AGENTS.md). Use the [frontend source map](../docs/FRONTEND.md) for implementation details and the [product workflows](../docs/PRODUCT.md) for behavior to preserve.

## Work within existing boundaries

- Keep route composition in `app/`, role and domain UI in `components/{admin,approver,attendance}/`, and reusable primitives in `components/ui/`. Use the `@/` alias for app-local imports. Prefer composing existing attendance blocks and shadcn/Radix primitives before adding variants or abstractions. Preserve controlled props, `asChild` behavior, form submission, and focus behavior when replacing markup.
- Style shared UI with the semantic Tailwind utilities mapped in [`app/globals.css`](app/globals.css), including surface, foreground, muted, border, ring, and destructive roles. Use [`cn`](lib/utils.ts) and existing CVA variants. Check light and dark token definitions before changing a shared primitive. Avoid spreading hard-coded feature colors or introducing a new palette, type system, or theme without an approved direction.
- Keep server data and mutations in the existing TanStack Query hooks, identity and role state in `AuthContext`, and transient form, dialog, filter, and navigation state near the owning UI. Preserve query inputs, identity and date scoping, `enabled` conditions, polling and invalidation behavior. Trace edge payloads to their handlers and direct table operations to their existing Supabase callers before changing either path.
- Keep session and profile handling, route guards, and server-side permissions intact. Visibility in the UI is separate from authorization. Preserve database RLS and handler checks, especially self access, organization-wide admin access, and attendance reporting scopes. Use `parsePKT`, `getPKTNow`, and `toPKT` according to their purposes in [`lib/utils.ts`](lib/utils.ts). Verify the timestamp representation at the API boundary.

## Modernization and verification

- Organize screens around role-specific tasks. Make the next action, status, and ownership easy to find. Consolidate repeated shell and workflow patterns where their contracts align. Remove redundant copy and decorative clutter after checking what information each role needs. Build a distinctive enterprise system through approved semantic tokens and consistent interaction patterns.
- Migrate small, working slices. Preserve route entry points, form validation, mutation feedback, and loading, empty, error, pending, and disabled states. Keep workflow and permission changes independently reviewable.
- Test keyboard navigation, visible focus, accessible names for icon controls, dialog entry and focus restoration, labeled fields, and status cues beyond color. Check mobile menu behavior, narrow-screen forms, dense tables and their overflow, and desktop keyboard interactions.
- Run the applicable [lint, type, and build checks](../AGENTS.md#development-and-verification). For changed flows, smoke-test the affected roles and denied access with test accounts. Include date boundaries or post-mutation refresh when those behaviors are involved.
