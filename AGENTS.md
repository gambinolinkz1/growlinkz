<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Growlinkz

Growlinkz is an agency platform: marketing site, business setup tools, client portal (`/portal`) and agency admin (`/admin`) in one Next.js app.

**Before any task**, read in order: `docs/project-overview.md`, `docs/architecture.md`, `docs/code-standards.md`, `docs/ui-context.md`, `docs/progress.md`. Follow `docs/ai-workflow-rules.md` — it holds the full rules and hard limits.

**Work rules**

- Work only on the task you were given, or the next unchecked one in the current phase of `docs/progress.md`. One task at a time, no drive-by refactors.
- Screens: match the design in `/design` (see `design/README.md`); rebuild with Tailwind + shadcn/ui.
- Pages and route handlers call `src/server/services/*`; only services touch Prisma or integrations.
- Unclear or conflicting docs on data model, money, access or integrations: stop and ask.

**Access (server-side, always)**

- Client data: every query is scoped by `clientId` behind `requireClientAccess()`.
- Admin pages: the admin layout only admits agency roles; each page also calls `requireSection(user, section)` from `src/server/access-policy.ts`.
- Owners come from `OWNER_EMAILS`; never hard-code an owner or a fake `clerkId`.

**Conventions**

- Money in kobo (integers); times stored in UTC, shown in Africa/Lagos.
- New env var → `.env.example` and the list in `docs/architecture.md`. New table/field → schema, migration, and the data model in `docs/architecture.md`.
- Never commit secrets or `.env*` files (except `.env.example`). Never run destructive DB commands against preview or production.

**Finishing a task**

1. `pnpm typecheck && pnpm lint && pnpm test` (plus `pnpm test:e2e` for key flows). Never mark a task done if any fail.
2. Tick it in `docs/progress.md` with the date and a one-line note; add new decisions under "Decisions".
3. Summarise what changed, how to test, and anything the human must set up.
