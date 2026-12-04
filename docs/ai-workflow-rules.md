# Growlinkz — AI Workflow Rules

Rules for any AI coding agent working on this repo.

## Before you start any task
1. Read these files in order: `project-overview.md`, `architecture.md`, `code-standards.md`, `ui-context.md`, `progress.md`.
2. Find the task in `progress.md`. Work only on the task you were given or the next unchecked one in the current phase.
3. If the task touches a screen, open its file in `/design` (see `design/README.md` for the route map and interactions) and match it. Rebuild it with Tailwind + shadcn/ui; don't paste the inline styles.
4. If something in the docs is unclear or conflicts, stop and ask. Don't guess on data model, money, access or integrations.

## While working
- One task at a time. Keep changes small and focused; no drive-by refactors.
- Follow the folder structure and the "pages → services → Prisma/integrations" rule.
- Every client-data query is scoped by `clientId` with an access check. No exceptions.
- New tables or fields: update `prisma/schema.prisma`, make a migration, and update the data model section in `architecture.md`.
- New environment variable: add it to `.env.example` and the list in `architecture.md`.
- New dependency: say why in the PR. Prefer what's already in the stack.
- Use sample/seed data that matches the mockups for UI work; never hard-code it in components.
- Don't touch payment, token-encryption or webhook-signature code unless the task is about it.

## Hard rules (never do these)
- Never build or suggest features that create fake engagement: bot comments, fake likes or follows, engagement pods, or ways to avoid platform detection.
- Never store passwords for clients' social or Google accounts. OAuth or partner access only.
- Never log tokens, secrets or full personal data.
- Never let AI send messages or publish posts unless an enabled rule allows it for that client.
- Never run destructive database commands (reset, drop, delete data) against preview or production.
- Never commit `.env` files or secrets.
- Never mark a task done if typecheck, lint or tests fail.
- Never build sample, template or lookalike government documents (CAC, SCUML or any certificate).
- Never present name or SCUML results as final or as legal advice; always show the guidance label.
- Never let the SCUML engine invent categories; it may only pick from the lawyer-approved list.
- Never show customer ID documents to anyone except the assigned lawyer and the owner.

## When you finish a task
1. Run `pnpm typecheck && pnpm lint && pnpm test` (and `pnpm test:e2e` if you touched a key flow).
2. Check the screen at desktop and 390px width against the canvas.
3. Tick the task in `progress.md`, add the date and a one-line note (what changed, anything left over).
4. If you made a decision the docs don't cover, add it under "Decisions" in `progress.md`.
5. Summarise for the human: what you did, files changed, how to test, anything they need to do (keys, accounts, Meta/Google settings).

## Handling external setup
Some steps need the human: creating Meta/Google/Paystack apps, adding keys, business verification, app review, DNS, CAC lookup provider account, logo model API key, and anything the lawyer must approve (fees, SCUML list, restricted words, guarantee wording). When a task needs one, stop and list exactly what they must do and where, then continue once it's done.

## Prompts for the product's own AI (`lib/ai/prompts`)
- Write prompts in plain English with clear inputs and the exact JSON output shape.
- Include the client's brand brief, prices and FAQ; tell the model to say "I'll check and get back to you" instead of guessing facts.
- Replies: short, friendly, in the client's tone, move interested people to WhatsApp or a booking.
- Keep a `prompts/CHANGELOG.md` line for each prompt change.
