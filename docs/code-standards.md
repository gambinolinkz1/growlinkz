# Growlinkz — Code Standards

## General
- TypeScript `strict: true`. No `any`; use `unknown` and narrow.
- Small files: one component, service or job per file. Over ~250 lines → split.
- Names: components `PascalCase.tsx`, everything else `kebab-case.ts`. Functions say what they do (`draftReply`, `syncGa4Daily`).
- No dead code, no commented-out code, no `console.log` in commits (use the logger).
- Comments explain *why*, not *what*.

## Next.js
- Server Components by default. Add `"use client"` only for state, effects or event handlers.
- Data loading happens in Server Components through `server/services/*`. Never call Prisma from a component.
- Mutations use **Server Actions** (forms, buttons) or route handlers (webhooks, ingest, OAuth).
- Every page in `portal/` and `admin/` checks access at the top: `requireClientAccess` or `requireAgencyRole`.
- Use `loading.tsx` and `error.tsx` per section. Empty states for every list (no blank tables).

## Data and Prisma
- Every query on client data includes `clientId` in the `where`. Code review rejects any that doesn't.
- Money in kobo (`Int`); format with `formatNaira()`. Never floats for money.
- Dates stored UTC; display with `formatLagos()`.
- Migrations: `prisma migrate dev` locally; never edit an applied migration. Name migrations by purpose (`add_ad_rules`).
- Use transactions when writing more than one table for one action.

## Validation and errors
- Zod schema for every Server Action input, route body, webhook payload and AI output.
- Services throw typed errors (`NotFoundError`, `ForbiddenError`, `ValidationError`, `IntegrationError`). Route handlers map them to status codes.
- Never show raw errors to users. Log them to Sentry with `clientId` and the action.

## Integrations
- All third-party calls live in `server/integrations/<provider>/`. Services call these, not `fetch` directly.
- Wrap each provider call with timeout, retry (for 429/5xx) and a clear `IntegrationError`.
- Tokens are decrypted only inside integration code, never passed to the client side.
- Webhooks: verify signature first, store raw payload, return 200 fast, do the work in Inngest.

## Background jobs (Inngest)
- One function per file in `inngest/functions/`. Use `step.run` for each external call so retries are safe.
- Jobs must be idempotent (safe to run twice). Use unique keys (`postId`, external message id).
- Send failures to an alert (AI flag on the admin dashboard + Sentry).

## AI
- Only through `lib/ai`. No model calls from components or routes.
- Prompts in `lib/ai/prompts/` as Markdown with clear inputs; version them in git.
- Every output validated with Zod and saved as `AiDraft`.
- AI never posts or sends on its own unless an enabled rule allows that exact kind of message.
- Never build features that create fake engagement (comments, likes, follows).

## UI
- Use tokens and components from `ui-context.md`; no new colours or fonts without updating it.
- Real elements: `<button>`, `<a href>`, `<label>` + `<input>`. Icon-only buttons get `aria-label`.
- Contrast at least 4.5:1 for text. Touch targets at least 44px.
- Every page works at 390px width (sidebar collapses to a menu).
- Show "Sample data" nowhere in production; use real empty states.

## Business setup tools
- Name and SCUML results always show "pre-check / guidance only — confirmed by CAC / our lawyer".
- SCUML classification may only return categories from the lawyer-approved `ScumlCategory` table.
- Never render anything that imitates a CAC or SCUML certificate (no crests, logos, seals, signatures or real-looking numbers).
- Customer documents: private R2 bucket, signed URLs that expire in 5 minutes, access checked per order, every view logged.
- Logos: composed by our own rules from open-licence icons and fonts, no image AI. Clean (unwatermarked) files are made only by `makeLogoFiles()`, after its paid check. New fonts or icons go through `pnpm logo:assets`, which also updates `LICENSES.txt`.
- Business cards: the same rule. Clean files are made only by `makeCardFiles()`, after `canExportCard()`. Templates (`lib/cards/templates-*.ts`) start with a full-bleed background and keep words 3 mm or more inside the cut; the tests check every template at both sizes.
- QR codes: generated server-side with the `qrcode` library; store the target URL; test-decode before marking print-ready.
- Print PDFs: 85 × 55 mm with 3 mm bleed and 4 mm safe margin; fonts embedded.

## Testing
- **Vitest** for services, AI output parsers, HMAC verification, money and date helpers.
- **Playwright** for key flows: sign in, approve a post, approve and send a reply, ingest a lead, view the dashboard.
- Every bug fix comes with a test that would have caught it.

## Git
- Branches: `feat/…`, `fix/…`, `chore/…`. Small PRs (one feature or fix).
- Commit messages: imperative and specific (`Add HMAC check to lead ingest`).
- PRs must pass typecheck, lint, tests and build on Vercel preview.
- Update `progress.md` in the same PR when a task is done.

## Tooling
- ESLint (next/core-web-vitals + typescript) and Prettier. `pnpm` as package manager.
- Scripts: `dev`, `build`, `lint`, `typecheck`, `test`, `test:e2e`, `db:migrate`, `db:seed`, `test:db:migrate`, `test:db:seed`, `test:db:reset`.
- Tests read `.env.test` only and run against the test database branch; see Environments in `architecture.md`.
- `db:seed` creates the agency, 3 team roles and demo clients matching the mockups.
