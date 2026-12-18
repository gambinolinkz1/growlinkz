# Growlinkz — Progress

Status key: `[ ]` to do · `[~]` in progress · `[x]` done (add date + one-line note)
Current phase: **Phase 1**, with the client portal parts of Phases 2, 3, 6 and 8 under way

## Phase 0 — Project setup

- [x] 2026-12-04 — Create repo `growlinkz` (Next.js App Router, TypeScript strict, Tailwind, pnpm). Existing scaffold verified with a successful build.
- [x] 2026-12-04 — Added shadcn/ui with Radix; configured Growlinkz colour and Inter/Space Grotesk font tokens.
- [x] 2026-12-04 — Added Prettier, Vitest, Playwright, typecheck/test/e2e scripts, and db script placeholders.
- [x] 2026-12-04 — Added Neon + Prisma 7 setup, environment templates, the shared server client, and the initial core-model migration.
- [x] 2026-12-04 — Added Clerk provider, sign-in/sign-up routes, middleware, and first authenticated User upsert for portal/admin layouts.
- [x] 2026-12-04 — Added agency-role and client-access guards with membership/assignment rules and unit tests.
- [x] 2026-12-04 — Added the Inngest client, `/api/inngest` serve route, and a hello-world event function.
- [x] 2026-12-04 — Added Sentry Next.js instrumentation and environment templates; linked Growlinkz to Vercel and confirmed its GitHub repository connection.
- [x] 2026-12-04 — Added an idempotent `db:seed` for OWNER/MANAGER/CREATOR roles and Verity, Greater Place, and OrthoRoyal demo clients.
- [x] 2026-12-04 — Confirmed all six workflow documents are present under `/docs`.

### Phase 0 review fixes

- [x] 2026-12-04 — `syncCurrentUser` finds by clerkId, then links by verified email, else creates; `OWNER_EMAILS` grants OWNER; seed no longer creates a fake-clerkId owner.
- [x] 2026-12-04 — Admin layout redirects non-agency users to `/portal`; added `requireSection()` and `canAccessOrderType()` in `server/access-policy.ts` per the role table.
- [x] 2026-12-04 — Replaced the `cn` package with clsx + tailwind-merge in `src/lib/utils.ts`; moved `shadcn` to devDependencies.
- [x] 2026-12-04 — `syncCurrentUser` skips the write when email, name and owner role are unchanged.
- [x] 2026-12-04 — Tests for LAWYER/DESIGNER and membership-less client denial, client users denied every admin section, and `requireSection` for every role.
- [x] 2026-12-04 — Added the Growlinkz section to `AGENTS.md` and a `CLAUDE.md` pointing to it.
- [x] 2026-12-04 — Fixed the `pnpm build` failure on `/sign-in` and `/sign-up` (blocking client hook under cacheComponents) by wrapping `<SignIn />`/`<SignUp />` in `<Suspense>` with a card-sized fallback. `<ClerkProvider>` (non-dynamic) needs no boundary.

## Phase 1 — Marketing site

- [x] 2026-12-04 — Landing page `/` in `src/components/marketing/` (server components; small client parts for the rotating word, lead card, work filter, services tabs, billing toggle, FAQ). Reduced motion stops all animation; axe clean at 1440 and 390px. Screenshots are placeholders in `public/work/`; audit form UI only until the next task.
- [x] 2026-12-04 — Audit form: Server Action + zod (WhatsApp normalised to E.164) saves `AuditRequest`; rate limit 3/hour per HMAC-hashed IP, same-number repeats within 24h ignored, honeypot. Team email via Inngest `send-audit-request-email` → Resend (idempotent, retried). Live send test pending `AUDIT_TEAM_EMAIL`.
- [x] 2026-12-04 — SEO: site metadata (`metadataBase` from `NEXT_PUBLIC_APP_URL`), generated OG image, `sitemap.xml`, `robots.txt` (blocks /admin, /portal, /api). GA4 + Meta Pixel load from `NEXT_PUBLIC_GA4_ID` / `NEXT_PUBLIC_META_PIXEL_ID` only after cookie consent; no IDs = no banner, no scripts. Verified with a test-ID build (`E2E_ANALYTICS=1`).
- [x] 2026-12-17 — `/privacy` and `/terms` (static, marked "Draft — pending legal review"), linked from the footer, next to the terms tick box at every checkout (new tab) and below sign-in and sign-up; both in the sitemap. The refunds section of `/terms` is drawn from `src/config/order-terms.ts`, the same text checkout shows.
- [x] 2026-12-17 — Branded sign-in and sign-up: our colours, fonts, radius and pill buttons on every Clerk component through `appearance` (`src/config/clerk-appearance.ts`, set on `ClerkProvider`, so the user menu gets it too), with the Growlinkz logo and "Track orders, files and your growth in one place" above the card and the terms and privacy links below.
  - **Not checked locally:** Clerk's card doesn't load from the local test server (its development instance refuses the address), and the Vercel preview needs a Vercel sign-in, so the styled card hasn't been seen yet.
- [x] 2026-12-17 — Live address `https://www.growlinkz.com`: production always uses it for links, metadata, sitemap, robots, emails and the lead-form snippet; `growlinkz.com` and `growlinkz.vercel.app` redirect there for good (not `/api/*`); emails reply to `hello@growlinkz.com`.
- [ ] Real screenshots and links for Verity, Greater Place, Donquixote, Stereolinkz, OrthoRoyal
  - 2026-12-04 — Done for Verity, Donquixote, Stereolinkz, OrthoRoyal (copy + link) and new BopStore card (1600×1000 WebP via next/image). Still waiting on the owner for:
    - Hero stat number (`[NUMBER]+` TODO in `content.ts`)
    - Footer Instagram and WhatsApp links (TODO in `content.ts` / `Footer.tsx`)
  - 2026-12-05 — Greater Place: real screenshot (WebP), nonprofit copy and tags; placeholder SVG removed.

## Phase 1b — Business setup tools (name, CAC, SCUML, logo)

- [x] 2026-12-05 — Setup · Name & SCUML check (`/start`): first choice + backup name, "suggest names" mode, CAC pre-check via a licensed lookup provider, domain + Instagram handle check
  - Built with **mock** CAC and domain providers (test-data notice shown). To go live: add the Dojah or Prembly provider in `server/integrations/cac-lookup/`, set `CAC_LOOKUP_PROVIDER` + key; same for domains. Instagram handle is shown as "Not verified" until we have an official source.
  - AI name ideas (`lib/ai/suggest-name-ideas`): meaning + 1–10 rating, filtered by our naming rules, CAC tag on each. Every result carries "Pre-check only — confirmed by CAC / our lawyer".
  - Both actions rate-limited (10/hour per hashed IP, `RateLimitEvent`); every AI call logged as `AiDraft` with provider, model and cost.
  - SCUML categories and restricted words are a **placeholder list pending lawyer approval** (`prisma/scuml-categories.ts`, `RESTRICTED_WORDS`). Seed never overwrites rows marked `APPROVED`.
  - `/start/order` is not built yet; "Register it with us" opens WhatsApp (`wa.me`, `NEXT_PUBLIC_WHATSAPP_NUMBER`) with the chosen names and business type prefilled.
  - 2026-12-05 — PR #2 follow-ups: Anthropic default is now `claude-haiku-5-5`; `NameCheckTool` split into `use-name-check` + `ModeTabs`, `NameCheckForm`, `NameIdeasPanel`, `NameCheckResults`, `RegisterCta` (no behaviour change); `allowedDevOrigins: ["127.0.0.1"]`; build migrates only on Vercel production.
- [x] 2026-12-05 — SCUML engine: AI matches the business description to the lawyer-approved category list (required / may be required / not required, with reason)
  - `lib/ai/classify-scuml` picks a slug from the `ScumlCategory` table only (schema enum + check), returns reason, quoted phrase and a follow-up question for "maybe"; keyword matcher is the fallback. Table seeded with 15 draft categories, all pending lawyer approval.
- [x] 2026-12-08 — `/start` is rules-only: no sample CAC results, SCUML by keyword rules, AI only for "Suggest names"
  - Replaces the mock providers, test-data notice and AI SCUML classifier described above. `CAC_PROVIDER=rules` is the default; Dojah/Prembly is a stub.
  - `RestrictedWord` (13 placeholder words, pending lawyer approval, inserted by the migration), `NameCheck` with lawyer override fields (no screen yet), `NameIdeasCache`.
  - Domains use free RDAP. On 2026-12-08 the `.ng` registry's RDAP server returned 502 for every name, so `.com.ng` shows "couldn't check" and each check takes about 5 s until it recovers.
- [x] 2026-12-08 — SCUML categories replaced: 19 from the SCUML Regulations 2013 and 2 from Kuda, all pending lawyer review, with `source` and `active`
  - Inserted by migration `replace_scuml_categories`; old placeholder rows are switched off, lawyer-approved rows are untouched. `requirement` and `reason` are unused: drop them in a later migration.
- [x] 2026-12-08 — Setup · Order & pay (`/start/order`): services, price breakdown, terms, Paystack, webhook, receipt and owner emails, success page, placeholder order page
  - OWNER edits prices at `/admin/settings/prices`, with a change log. Tested against a stand-in for Paystack; **not yet with real Paystack test keys**.
- [x] 2026-12-08 — Animated payment confirmation (`/start/order/success`): confirming, paid, still confirming after 60s, failed or cancelled with “Try payment again”. CSS animations plus `canvas-confetti`, loaded only when used.
- [ ] Order & pay: lawyer profile + CAC accredited agent link, and a real customer review (the design has placeholders; needs the owner)
- [x] 2026-12-10 — Track + Admin · Service orders: customer tracker `/start/track/[token]` (steps with Lagos dates, "What we need from you" uploads to private R2, public updates, check on CAC) and "find my order" by number + email; `/admin/orders` list + detail for OWNER and assigned LAWYER (status, assign lawyer, name approved/rejected with backup switch, SCUML override, internal notes vs public updates, documents with audit-logged 5-minute links); status changes email the customer via Inngest `order/status-changed`
  - Replaces `/start/orders/[id]`. Migration `add_order_tracking` renames `IN_PROGRESS` → `LAWYER_REVIEWING` and `FILED` → `REGISTRATION_FILED`, and gives existing orders a random token.
  - Not checked against a real R2 bucket or Resend yet (no keys here); the presigner matches AWS's published test vector. Admin screens not checked in a browser (needs a Clerk sign-in).
  - 2026-12-10 — E2E passes on the new test branch (28 passed, 2 analytics tests skipped as before). New `e2e/tracker.spec.ts`: valid link, public updates only, Lagos dates, axe; bad links and order numbers are real 404s with `noindex`.
- [ ] Setup · Registration tracker, rest: WhatsApp updates, final certificates download, estimated completion date, "Your business journey"
- [x] 2026-12-10 — Setup · Logo builder (`/start/logo`): describe → 12 ideas at a time → editor (name, tagline, font, palette or hex, searchable icon, layout, spacing) with live previews on white, dark, shop sign and phone → "Add to order"
  - No image AI: icons (Lucide, ISC), 15 Google Fonts (OFL), 12 palettes and 4 layouts, combined by a seeded shuffle. One AI text call only when the keyword rules find no industry.
  - Previews are watermarked. After payment `make-logo-files` stores SVG (light and dark), PNG 512/1024/2048, favicon and 1080 avatar in private R2; the tracker has the download links.
  - An order without a logo can add one from its tracker (second payment). `/admin/orders/[id]/logo` lets OWNER and DESIGNER edit the logo and replace the files.
  - Migration `add_logo_designs`. Applied to the test database only.
  - **Not checked live:** a real R2 upload, a real Paystack payment, the AI call with a real key, and the admin screens behind a sign-in (their components were checked on a temporary page).
- [x] 2026-12-11 — Branding-only orders: "Add to order" on `/start/logo` goes straight to a logo-only checkout, with CAC registration as an optional extra; two-step tracker (Paid → Files ready); emails, admin and validation accept orders without a registration
  - Migration `allow_branding_only_orders` (`backupName` and `businessType` can be null). Applied to the test database only. `/admin/orders` has a "Type" filter.
  - `e2e/branding-order.spec.ts` goes through Paystack's test API and a signed webhook. Making the files (Inngest, R2) and the admin screens were not checked live.
- [ ] Logo builder, rest: "Have a designer polish it", trademark check as a service, uploading a designer's own SVG
- [x] 2026-12-11 — Setup · Business card creator (`/start/cards`): details form, 8 designs in the logo's colours and font (or just the business name), editable colours and font, front and back, QR code on either side (WhatsApp with optional text, vCard, website, Instagram) with "Scan to test"
  - After payment `make-card-files` stores a print-ready PDF (3.5 × 2 in or 90 × 55 mm, 3 mm bleed, crop marks, outlined text), a 300 dpi PNG of each side and a `.vcf` in private R2; the tracker has the download links. Previews are watermarked.
  - "Add to order" makes an order for cards alone (plus the logo if it isn't paid for), or adds them to an order from its tracker. `/admin/orders/[id]/cards` lets OWNER and DESIGNER edit the card and make the files again; the designer's list is now "Design orders".
  - Files-only card terms, and a nightly job that deletes unpaid card drafts 30 days after their last change.
  - Migration `add_business_card_designs` (new table, price list wording: "Business card files"). Applied to the test database only; production runs it on build.
  - **Not checked live:** a real R2 upload, a real Paystack payment, and the admin screens behind a sign-in. The PDF was checked by eye on screen and its measurements by tests; no print shop has tried it.
- [x] 2026-12-11 — Terms for every kind of item at every checkout (registration, logo, cards; Starter and add-ons too), accepted together, with the versions stored on the order. The nightly job also cancels orders unpaid after 30 days and erases the customer's contact details. No migration.
- [x] 2026-12-11 — Starter bundle: each part’s share of the price is saved on the order, the bundle has its own refund line (`BUNDLE_TERMS`), and the admin order page shows what is refundable now per item. No migration.
  - **Not checked live:** the admin order page behind a sign-in, and a real refund.
- [ ] Logo and card builders: print stacked Yoruba tone marks (ọ̀, ẹ́)
- [ ] Business cards, rest: print orders (quantity, finish, delivery), CMYK colours if a printer asks
- [ ] Admin · Service orders, rest: print jobs for the designer (registration, SCUML and logos done 2026-12-10, card files 2026-12-11)
- [x] 2026-12-17 — `LAWYER` role: sign-in lands on Service orders, and the OWNER gives the role at `/admin/team` (document access logging done 2026-12-10)
- [ ] Lawyer to supply: SCUML category list, restricted-name words, fees, refund/guarantee wording

## Phase 2 — App shell, clients and access

- [x] 2026-12-16 — Portal and admin layouts with sidebars (desktop + mobile); a switcher for people with several businesses, and "View as client" for the team
- [~] Admin · All clients: list and add client done 2026-12-16; health status is still to do
- [~] Admin · Client detail: details, people, website, lead key, reports and invoices done 2026-12-16; connections, brand brief and activity are still to do
- [x] 2026-12-17 — Admin · Team (`/admin/team`, OWNER only): staff with role, access, assignments and last sign-in; invite by email with a role (given on the first sign-in with that email verified, Google too), resend and revoke invites, change role, deactivate and reactivate, all audited. Migration `add_team_management`.
  - Assignments are shown, and still set on each client's page. The AI controls, integrations and white-label parts of the canvas's "Team & settings" aren't built.
  - **Not checked live:** the page behind a sign-in (checked on a temporary page with sample rows) and a real Clerk invitation email.
- [x] 2026-12-16 — Invite client owners and members by email (Clerk invitation → `ClientMembership` on the first sign-in with that verified email). They land on the dashboard; `/portal/connect` is a placeholder for now
  - **Not checked live:** a real Clerk invitation email.
- [x] 2026-12-16 — My orders (`/portal` without a client): setup orders placed with the visitor's verified emails, with tracker links and files

## Phase 3 — Leads (Verity first)

- [x] 2026-12-16 — `POST /api/leads/[clientKey]` for client website forms (replaces `/api/ingest/leads`): secret key, the client's domain only, rate limits, honeypot
- [ ] `/api/ingest/events` (clicks and views from client websites)
- [~] Lead key made in Client detail, with an example form (2026-12-16); connecting the Verity site is still to do
- [x] 2026-12-16 — Client · Leads: funnel, filters, search, status, CSV export, and an email per lead or once a day
  - **Not checked live:** the lead emails (needs Inngest and Resend).
- [ ] Admin · Leads (all clients, hot, follow-up)
- [ ] Lead owner, follow-up time and reminders job (status changes done 2026-12-16)
- [~] Client · Dashboard first version: website, leads, latest report, open orders and next invoice done 2026-12-16; the leads by source chart is still to do

## Phase 4 — Meta connect + Smart inbox

- [ ] Meta app in development mode; Facebook Login for Business; store encrypted tokens in `Connection`
- [ ] Client · Sign up & connect (Facebook/Instagram card working)
- [ ] Meta webhooks (comments, DMs) → `inbox.process-incoming`
- [ ] AI reply drafts (`lib/ai/draftReply`) with brand brief + FAQ
- [ ] Admin · Smart inbox (list, thread, approve and send, auto-reply rules)
- [ ] Conversations become leads with source = post or ad
- [ ] Prepare Meta business verification + app review (needs CAC registration)

## Phase 5 — Content

- [ ] Brand brief editor on Client detail
- [ ] Admin · Content studio (generate plan, edit drafts, send for approval)
- [ ] Media upload to R2
- [ ] Client · Content & approvals (approve / request change, calendar) + 48h auto-approve job
- [ ] `content.publish-post` to Facebook and Instagram
- [ ] Admin · Calendar (all clients, filters, gaps warning)

## Phase 6 — Analytics + reports

- [x] 2026-12-17 — GA4 and Search Console daily syncs with a Google service account (not OAuth): Client detail › Connections (property ID, site, "add as Viewer" steps, Test connection, Refresh now), daily Inngest sync + rate-limited refresh, 13 months kept, permission errors → admin alert + Sentry
  - **Not checked live:** real Google answers (tests mock Google), the Inngest runs, and the portal and admin pages behind a real sign-in.
- [ ] Meta Page/Instagram insights daily sync
- [~] Client · Website: address, status, picture, last update and change requests done 2026-12-16; visits chart (this month vs last), "Where visitors came from", top pages and "What people searched on Google" done 2026-12-17, with not-connected and "data paused" states; site health is still to do
- [~] Client · Dashboard full version: website card (visits chart, top sources and searches) done 2026-12-17; AI weekly summary and connected accounts still to do
- [ ] `reports.draft-monthly` + Admin · Reports (draft all, edit, approve and send)
- [x] 2026-12-16 — Client · Reports: list, report page and PDF; the team uploads the PDF and the numbers in Client detail, then publishes (Draft/Published, "Preview as client" for the OWNER)
  - **Not checked live:** uploading to and downloading from R2.

## Phase 7 — Ads

- [ ] Meta ads read (campaigns, daily stats) → Client · Ads and Admin · Ads manager
- [ ] Google Ads read (needs developer token)
- [ ] AI ad notes + rules engine (alerts first; automatic actions behind a setting)
- [ ] Campaign templates by industry

## Phase 8 — Billing

- [ ] Paystack plans (monthly / quarterly) and subscriptions
- [x] 2026-12-16 — Retainer invoices: the OWNER makes one, Paystack takes the payment, the signed webhook marks it paid
  - **Not checked live:** a real Paystack payment of an invoice.
- [ ] Paystack webhook → Subscription
- [~] Client · Billing: plan, next payment, invoices and setup orders done 2026-12-16; invoice PDFs are still to do

## Phase 9 — WhatsApp and polish

- [ ] WhatsApp Cloud API connect (embedded signup) and inbox channel
- [ ] "Move to WhatsApp" from inbox with price list
- [ ] Connection expiry alerts; AI flags on All clients
- [ ] Mobile pass on every screen; accessibility pass

## Later

- TikTok posting and insights · LinkedIn/YouTube · mobile app · public API · white-label for other agencies

## Decisions

- 2026-12-17 — Website analytics use one Google service account, not OAuth per client: no client tokens to store, encrypt or refresh, and the team gives access the way Google expects (add the email as Viewer). Google Ads and Business Profile will still need OAuth or a developer token later.
- 2026-12-17 — Google calls are plain `fetch` with a JWT signed by node crypto, not the `googleapis` package (tens of MB for two endpoints). Charts are hand-made SVG, not Recharts: one line chart and bars, server-rendered, with a table view, so no new dependency.
- 2026-12-17 — Website numbers compare this month so far with the same days of last month, not the whole of last month, so a half-done month doesn't look like a drop. GA4 users can't be added up across days, so the portal shows visits (sessions); daily users are stored for later.
- 2026-12-17 — Clerk's styles go in a `clerk` CSS layer placed before Tailwind's utilities (`globals.css`), so the Tailwind classes in `clerk-appearance.ts` beat Clerk's own. Colours and fonts use Clerk's variables; Clerk's logo is off because the page shows ours.
- 2026-12-17 — The privacy policy names every service that receives personal data. Besides the list we were given it names Inngest (our background jobs) and says the logo builder may send a business description to Gemini; Anthropic isn't named while Gemini is the provider in use. It promises an answer to rights requests within 30 days.
- 2026-12-17 — Production's address is fixed in code (`src/config/site.ts`), not taken from `NEXT_PUBLIC_APP_URL` (supersedes part of the 2026-12-04 `getSiteUrl()` decision): Vercel's own production variable would give the shorter `growlinkz.com`, and a leftover variable could point people at the old address. Redirects live in `next.config.ts` and skip `/api/*`, because Paystack, Inngest and lead forms post there and don't follow redirects.
- 2026-12-17 — Deactivating a team member clears `agencyRole` and keeps it in `deactivatedRole`, instead of adding a "deactivated" check to every role query: nothing can forget the check. Their Clerk account stays, so they can still see their own setup orders. Owners from `OWNER_EMAILS` can't be changed at `/admin/team`, because sign-in gives the role back.
- 2026-12-17 — Team invites follow the client-invite rule: the role comes from our `TeamInvite` row and an email Clerk has verified, never from the link, and works once. Client invites already linked on any sign-in with a matching verified email, so they are unchanged.
- 2026-12-16 — Client websites send leads to `/api/leads/<key>`, replacing the planned HMAC `/api/ingest/leads`: a browser form can't keep a signing secret. The key can be read in the page source, so it can only add leads, works only from the client's own domain in a browser, is stored as a hash, and can be replaced at any time.
- 2026-12-16 — Portal access comes from our `ClientInvite` row plus an email Clerk has verified, never from the link in the invitation. An invite works once, so removing someone keeps them out.
- 2026-12-16 — A MANAGER sees only assigned clients and is assigned to the ones they create. Fees, account managers, invoices and Billing are for the OWNER only.
- 2026-12-16 — My orders match the signed-in person's own verified emails. Setup orders are not shared with the other people at a client.
- 2026-12-16 — Reports are Draft or Published, and clients see only Published ones (supersedes "visible as soon as it is saved"). Replacing a month makes it a draft again, even if it was published, so nothing unchecked reaches the client. Managers can publish; "Preview as client" is for the OWNER.
- 2026-12-16 — GitHub Actions runs typecheck, lint and unit tests on every PR, with a placeholder `.env.test` that points at a host that can't exist. E2E stays local because it needs the test database.
- 2026-12-16 — An invoice's amount never changes: cancel it and make another. Every "Pay now" is a new Paystack reference, and only the webhook marks an invoice paid. A wrong amount, a second payment or a payment for a cancelled invoice alerts Sentry.
- 2026-12-16 — Change requests from the Website page are the first items in `/admin/inbox`; conversations join them in Phase 4.
- 2026-12-16 — Website status is set by hand. Nothing monitors client sites yet.
- 2026-12-11 — Each part of the Starter bundle follows its own refund rule, on its share of the bundle price. If the names are rejected the customer keeps the logo and cards, or is refunded for them while their files aren’t ready.
- 2026-12-11 — SCUML has no refund rule of its own, so admin treats it like the registration: refundable when both names are rejected, less CAC charges (confirmed by the owner). "Files ready" counts from the first time files were made, also while a newer version is on its way.
- 2026-12-11 — Unpaid orders are cancelled and erased 30 days after they were made, but not when a wrong amount was received (MISMATCH): someone still has to contact that customer. Business names are kept on the erased order (confirmed by the owner).
- 2026-12-11 — Unpaid card drafts are deleted 30 days after their last change, not 30 days after they were made, so a card someone is still working on stays. A branding-only order completes itself when its last files are ready.
- 2026-12-11 — A card with a logo on it needs the logo paid for, because the print PDF contains the clean logo. A name-only card needs just the card.
- 2026-12-11 — `BUSINESS_CARD` now means files to print, not 100 printed cards. The migration changes our original label and description only where nobody edited them, and keeps every price.
- 2026-12-11 — Stacked tone marks (ọ̀, ẹ́) can't be printed on cards or logos yet: they have no single character, and placing them needs new font data. The builders say which letter to use instead. Single letters (ọ, ẹ, ṣ, á, à) work.
- 2026-12-11 — Card PDFs are RGB. Proper CMYK needs the printer's colour profile; most digital printers convert RGB themselves.
- 2026-12-11 — `pdf-lib` for the PDF (pure JavaScript, sets trim and bleed boxes, draws SVG paths) and `qrcode` for codes; `jsqr` in tests only, to read the codes back as a phone would.
- 2026-12-10 — The tracker is `/start/track/<token>`, not `/start/orders/[id]`: a separate 256-bit token, made by a Postgres column default, so every row has one however it was inserted. "Find my order" emails the link to the order's address and never shows it on screen.
- 2026-12-10 — Order statuses follow the tracker steps. NAME_APPROVED / NAME_REJECTED are set only by "name approved/rejected" (so a rejected first choice always switches to the backup); the other statuses are set by hand. REFUNDED and CANCELLED are OWNER only. A lawyer opening an order not assigned to them gets a 404.
- 2026-12-10 — Logos are composed by rules from open-licence icons and fonts (supersedes the planned vector image model and `LOGO_MODEL_API_KEY`). Other businesses can end up with the same symbol, so the builder says so and suggests a trademark check.
- 2026-12-10 — Ordering copies the logo draft onto the order, and a paid logo can't be changed by the customer, only by the team (they ask on WhatsApp).
- 2026-12-11 — Orders don't need a registration: a logo or business cards can be bought alone (supersedes "no logo-only orders" of 2026-12-10 and "every order has exactly one CAC registration" of 2026-12-08). SCUML still needs one. A visitor who already checked names keeps the registration order, with a link to order only the logo.
- 2026-12-11 — A logo-only order completes itself when its files are ready, which also emails the customer. With cards or a registration on the order, the team sets the status.
- 2026-12-10 — Existing customers add a logo from the tracker as a second `Payment`; the items join the order only in the webhook.
- 2026-12-10 — DESIGNER gets a separate, smaller query and page instead of being added to `canSeeOrder`, which would also have let them change statuses and see contact details. Every designer sees every paid logo order; there is no assignment yet.
- 2026-12-10 — "Replace the file" means saving from the editor, which makes every file again. Uploading a finished file from another tool is not built.
- 2026-12-10 — `opentype.js` is pinned to 2.0.0 (2.0.1 was hours old). We write path data ourselves because its `toPathData()` can output `NaN`, and kerning is measured in Chromium because it can't read some fonts' kerning tables.
- 2026-12-10 — CAC's answer is stored per name (`firstNameDecision`, `backupNameDecision`) instead of a "name in use" flag, so "first rejected, filing backup" and "both rejected" are different states.
- 2026-12-10 — Bad tracker links are answered with a 404 in Proxy (token format check, then one indexed lookup), not by the page: under Cache Components a page's `notFound()` streams after a 200 shell. A database error in Proxy lets the request through, and the page still shows not-found.
- 2026-12-10 — Only status changes are emailed. Public notes show on the tracker without an email; internal notes never leave the admin.
- 2026-12-10 — Documents: presigned PUT signed with the file's Content-Type, then a server check of size and first bytes (deleting failures), because a presigned PUT can't enforce a size limit. Refused document views are logged too (`order-document.view-denied`). `aws4fetch` instead of the AWS SDK: one small dependency for signing.
- 2026-12-10 — The lawyer's SCUML override is saved on the order's `NameCheck` (`lawyerOverride*`), as planned; an order without a name check can't be overridden.

- 2026-12-08 — The payment page stays at `/start/order/success?reference=…`, not `/start/order/[number]`: order numbers are guessable, references aren't. Only Paystack's `failed` and `abandoned` count as failed; any other answer keeps confirming, so nobody who may have paid is told to pay again.
- 2026-12-08 — Paystack uses redirect checkout, so only `PAYSTACK_SECRET_KEY` is needed (no public key). Only the signed webhook marks an order paid.
- 2026-12-08 — `Order` + `Payment` replace the planned `ServiceOrder`. Every order has exactly one CAC registration; incorporated trustees have no listed price and order on WhatsApp (supersedes the 2026-12-05 WhatsApp-only decision).
- 2026-12-08 — Placeholder prices ship in the migration. Live keys only sell prices the OWNER has saved. The refund policy text is in `src/config/order-terms.ts`; each order stores the version accepted.
- 2026-12-08 — In Codespaces development only, Server Actions accept the origin `localhost:3000`, because the Codespaces proxy rewrites it.
- 2026-12-08 — No server-side search of search.cac.gov.ng: it sits behind a Cloudflare challenge and we don't work around it. Names get our rules check, then the lawyer confirms with CAC. Visitors can search CAC themselves.
- 2026-12-08 — SCUML is rules-only again (supersedes the 2026-12-05 AI classifier decision). No match = no card; the null result is still saved on `NameCheck`. An empty category table is reported to Sentry.
- 2026-12-08 — AI on `/start` is limited to name ideas: 3 requests/hour per IP hash, 30-day cache, `AI_DAILY_LIMIT` (200). The fallback is a message, not rule-based ideas (as decided 2026-12-05).
- 2026-12-08 — Restricted words are inserted by a migration, not `db:seed`, because production is migrated but never seeded.
- 2026-12-08 — `NameCheck` stores the business description, so the lawyer can judge SCUML when nothing matched. No IP or contact details.
- 2026-12-04 — Every task ships on a `feat/…` branch with its own PR and Vercel preview; `main` is the live site.
- 2026-12-04 — SCUML check uses a word-boundary keyword matcher over the `ScumlCategory` table for now (never invents a category; incorporated trustees fall back to non-profit). The AI classifier item stays open.
- 2026-12-05 — The AI SCUML classifier replaces the keyword matcher; the matcher stays as the fallback (no key, AI error, invalid output twice, or the daily cap), so the card always shows. An empty category table never returns "not required".
- 2026-12-05 — `lib/ai` is provider-agnostic: `AiProvider.generateJson`, Gemini (`gemini-3.5-flash-lite`, default while testing) or Anthropic (`claude-haiku-5-5`, low effort; Haiku has no server-side refusal fallback, so a refusal gets the normal retry), picked by `AI_PROVIDER`. Output is always re-validated with Zod; retry once, then FAILED.
- 2026-12-05 — `AiDraft.clientId` is optional so public `/start` calls can be logged; kinds `NAME_IDEAS` / `SCUML_CHECK` and status `FAILED` added; `SENT` means shown to the visitor. Public AI calls are capped at 1,000 per rolling 24 h as a cost guard.
- 2026-12-05 — Rate limits are generic (`RateLimitEvent`, per bucket + hashed IP) rather than per-feature tables. The table isn't pruned yet; add a cleanup job when it grows.
- 2026-12-05 — Tests use `.env.test` and a separate Neon test branch, guarded by `ALLOWED_TEST_DB_HOST` (`test/env.mts`). Playwright builds and starts its own server on port 3100 with `NODE_ENV=test` rather than reusing `pnpm dev`, so it can't hit the dev database (and avoids the dev-server 127.0.0.1 hydration block).
- 2026-12-05 — Until `/start/order` exists, "Register it with us" opens WhatsApp with the first choice, backup and business type prefilled. Without `NEXT_PUBLIC_WHATSAPP_NUMBER` the link still opens WhatsApp and asks who to send to.
- 2026-12-05 — `pnpm build` runs `prisma/build.mjs`: always `prisma generate`, `prisma migrate deploy` only when `VERCEL_ENV=production`. Preview databases are migrated by hand, so a preview build can never change a shared database.
- 2026-12-05 — Name ideas don't fall back to rule-based suggestions; without AI the page says ideas are unavailable and own-name checks still work.
- 2026-12-04 — `getSiteUrl()` resolves the site origin from `NEXT_PUBLIC_APP_URL` → `VERCEL_PROJECT_PRODUCTION_URL` → `VERCEL_URL` → localhost; used by metadataBase (and so canonical + OG image), sitemap and robots.

- 2026-12-04 — Audit emails go through Inngest (retries) rather than `after()`, which Next.js documents as best-effort. Rate limiting uses the database (hashed IP + time window), so no Redis is needed yet.

- 2026-12-04 — Owners are set by `OWNER_EMAILS`, not by seed data. Linking a Clerk sign-in to an existing row by email (or granting OWNER) requires a verified primary email; unverified sign-ins get no User row.

- 2026-12-04 — Stack: Next.js + TypeScript + Tailwind/shadcn, Neon + Prisma, Clerk (auth only; roles in our DB), Inngest jobs, R2 media, Anthropic API, Paystack, Resend, Vercel. One app; split a NestJS API later only if needed.
- 2026-12-04 — No fake engagement features. AI replies only to real comments and DMs; auto-send only for rules the agency enables.
- 2026-12-04 — Money in kobo; times in UTC, shown in Africa/Lagos.

## Blockers / needs the human

- Privacy and terms (2026-12-17):
  - Have the lawyer review `/privacy` and `/terms`, above all the liability limit, the governing-law line and the data-rights wording. Then remove "Draft — pending legal review" from `src/components/legal/LegalPage.tsx` and update the date in `src/config/legal.ts`.
  - Make sure `hello@growlinkz.com` receives mail: both pages send people there.
  - If `AI_PROVIDER` is switched to Anthropic, update the privacy policy's list first.
- Team (2026-12-17): run `prisma migrate deploy` on the preview database (migration `add_team_management`), or every signed-in page on the preview fails. Production migrates on deploy. Clerk invitations must be on (they already are for client invites).
- Report drafts (2026-12-16): run `prisma migrate deploy` on the preview database (migration `add_report_status`), or the dashboard, reports and client detail fail there.
- Client portal (2026-12-16):
  - Run `prisma migrate deploy` on the preview database (migration `add_client_portal`), or every portal and admin page on the preview fails.
  - Clerk: check that invitations are on and that the site's URL is an allowed redirect, then invite yourself with a second email.
  - Lead emails need Inngest, `RESEND_API_KEY` and a verified domain in `AUDIT_FROM_EMAIL`; Resend's test sender only reaches your own address.
  - Reports and website pictures need R2 and its CORS rule (below).
  - Invoices use the same `PAYSTACK_SECRET_KEY` and webhook URL as setup orders.
  - For each client: set the website address, make a lead key and put the example form on the site.

- Business cards (2026-12-11):
  - Run `prisma migrate deploy` on the preview database (migration `add_business_card_designs`), or saving a card there fails. Other pages keep working.
  - Check the "Business card files" price at `/admin/settings/prices`: it was set for 100 printed cards. The STARTER bundle too.
  - Anyone who already paid for "Business cards (100)" was promised printed cards: print those by hand.
  - Confirm or reword the card terms (`CARD_TERMS` in `src/config/order-terms.ts`).
  - Send one PDF to the print shop you use and scan the printed code before selling.
- Branding-only orders (2026-12-11):
  - Confirm or reword the logo terms (`LOGO_TERMS` in `src/config/order-terms.ts`), above all the refund line. The wording is a draft.
  - Run `prisma migrate deploy` on the preview database (migration `allow_branding_only_orders`), or logo-only checkout fails there.
- Logo builder (2026-12-10):
  - Run `prisma migrate deploy` on the preview database (migration `add_logo_designs`), or order and tracker pages on the preview fail.
  - Needs R2 (below) to make files, and Paystack to sell logos on the site. A logo paid for before R2 is set up waits and raises a Sentry error; opening it in the admin and saving makes the files.
  - Save the real Logo price at `/admin/settings/prices`.
  - Give the designer the role: invite them as Designer at `/admin/team`.
- Track + Admin orders (2026-12-10):
  - Run `prisma migrate deploy` on the preview database (migration `add_order_tracking`), or every order page on the preview fails.
  - Cloudflare R2: create a **private** bucket, an API token with Object Read & Write on it, and set `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` on Vercel (and `.env.local`). Add a CORS rule on the bucket: allowed origins = the production and preview site URLs, method `PUT`, header `Content-Type`. Until then the card says "Send on WhatsApp".
  - Give the lawyer the role: invite them as Lawyer at `/admin/team`. The OWNER can then assign them orders.
  - Lawyer to confirm which documents each service needs (`requiredDocuments` in `src/lib/order-documents.ts`).

- Order & pay: set `PAYSTACK_SECRET_KEY` (test key) on Vercel and in `.env.local`; set the webhook URL `https://<site>/api/paystack/webhook` in Paystack; save real prices at `/admin/settings/prices`. Customer receipts need a verified Resend domain and `AUDIT_FROM_EMAIL`. Lawyer to confirm the refund wording.
- Preview database: run `prisma migrate deploy` by hand, or name checks on previews fail. Dev: `pnpm db:migrate`.
- Vercel (Preview + Production): set `AI_PROVIDER=gemini` and `GEMINI_API_KEY` (and `IP_HASH_SECRET` if not set), and `NEXT_PUBLIC_WHATSAPP_NUMBER` (digits, country code first). `ANTHROPIC_API_KEY` only when switching to Anthropic. Production needs `DIRECT_URL` at build time for `prisma migrate deploy`.
- Lawyer to review the 21 SCUML categories and the restricted-word list. Broad keywords to look at: "designer" (matches graphic designers), "building" ("building an app"), "trust", "auto".
- Set `AUDIT_TEAM_EMAIL` (and on Vercel: `RESEND_API_KEY`, `AUDIT_TEAM_EMAIL`, `IP_HASH_SECRET`, Inngest keys). Verify a sending domain in Resend, then set `AUDIT_FROM_EMAIL`.

- Website analytics (2026-12-17):
  - Run `prisma migrate deploy` on the preview database (migration `add_website_analytics`), or client pages on the preview fail.
  - Google Cloud: create a project (or use one), enable **Google Analytics Data API** and **Google Search Console API**, create a service account with no roles, and make a JSON key. Set `GOOGLE_SA_EMAIL` (its email) and `GOOGLE_SA_KEY` (`base64 -w0 key.json`) on Vercel and in `.env.local`. Keep the key file out of the repo and delete the local copy.
  - For each client: add that email as **Viewer** in GA4 (Property access management) and as a **Restricted** user in Search Console, save the property ID and site in Client detail › Connections, then press Test connection.
  - Client sites must send the GA4 events `generate_lead`, `phone_click` and `whatsapp_click` (marked as key events) for the enquiry numbers to count.

- Meta app review and business verification need Stereolinkz Global Services Ltd registered (CAC).
- Google Ads API developer token application.
- Paystack business account for Growlinkz billing.
- Move to www.growlinkz.com (2026-12-17). **Do these before merging the PR**, or the live site redirects to an address that doesn't answer yet:
  - In Vercel → Project → Domains, add `www.growlinkz.com` and `growlinkz.com` (connected to the project, not a Vercel redirect) and set the DNS records Vercel shows. Wait until both show "Valid configuration".
  - Clerk production instance: its domain must be `growlinkz.com` (check DNS records for Clerk too), with `https://www.growlinkz.com` allowed.
  - Paystack: set the webhook to `https://www.growlinkz.com/api/paystack/webhook` (the old address keeps working, because `/api` isn't redirected).
  - Resend: verify `growlinkz.com`, then set `AUDIT_FROM_EMAIL` to an address on it. Make sure `hello@growlinkz.com` receives mail: every email's replies go there.
  - Google Search Console and Analytics: add `https://www.growlinkz.com`.
  - Set or remove `NEXT_PUBLIC_APP_URL` on Preview as you like; production ignores it.

## Log

- 2026-12-04 — Roles: OWNER (Gambino) sees everything; LAWYER sees only Service orders and the documents for their orders.
- 2026-12-04 — Business setup flow designed (name & SCUML check, order & pay, tracker, logo builder). Decision: no sample or lookalike CAC/SCUML certificates; show a plain "what you'll receive" list instead.
- 2026-12-04 — Docs created; mockup approved (landing page + 17 screens).
