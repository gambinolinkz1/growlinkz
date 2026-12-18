# Growlinkz — Architecture

## Stack

| Layer           | Choice                                                                        | Why                                                                              |
| --------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| App             | **Next.js (App Router) + TypeScript**                                         | Same as Verity; one app for marketing site, portal, admin and API                |
| Styling         | **Tailwind CSS + shadcn/ui**                                                  | Fast, matches the mockups; tokens in `ui-context.md`                             |
| Database        | **Neon Postgres + Prisma**                                                    | Same as Verity; branching for previews                                           |
| Auth            | **Clerk** (sign-in only)                                                      | Roles and client access live in our own DB (see Access)                          |
| Background jobs | **Inngest**                                                                   | Scheduled posts, webhook processing, daily syncs, retries, cron                  |
| Media storage   | **Cloudflare R2** (S3 API)                                                    | Cheap storage for reels and images; Vercel Blob is fine for small files          |
| AI              | **Gemini (testing) or Anthropic, switchable via `AI_PROVIDER`**, via `lib/ai` | Captions, replies, plans, report summaries, ad notes, name ideas                 |
| Email           | **Resend**                                                                    | Invites, approvals, reports                                                      |
| Payments        | **Paystack** (subscriptions + webhooks)                                       | Naira billing, cards and transfer                                                |
| Charts          | Hand-made SVG (`components/portal/analytics`)                                 | Dashboard charts; no chart library yet                                           |
| Validation      | **Zod**                                                                       | Every API input, webhook body and AI output                                      |
| Hosting         | **Vercel**                                                                    | Same as Verity                                                                   |
| Monitoring      | **Sentry** + Inngest dashboard                                                | Errors and failed jobs                                                           |
| CAC name lookup | **Licensed KYB provider** (Dojah or Prembly)                                  | Search registered names; no scraping                                             |
| Logo files      | **`opentype.js` + `sharp`**, Lucide icons (ISC), 15 Google Fonts (OFL)        | Logos composed by rules, no image AI; text becomes outlines, PNG and ICO made on the server |
| Business cards  | **`qrcode`** (QR codes) + **`pdf-lib`** (print PDF)                           | Same drawing code as logos; QR codes and files are made on the server |
| QR codes        | **`qrcode`** npm library                                                      | Scannable codes for cards (WhatsApp, vCard, website, Instagram)                  |
| Print files     | **PDF generation** (e.g. `@react-pdf/renderer` or headless Chrome)            | Print-ready cards with 3 mm bleed                                                |

No separate backend service in v1. If the API outgrows Next.js route handlers later, split it into a NestJS service; the folder structure below keeps that easy.

## Folder structure

```
src/
  app/
    (marketing)/            # landing page, /audit form
    start/                  # business setup tools (public)
      page.tsx              # name & SCUML check
      order/ orders/[orderId]/ logo/ cards/
    portal/                 # My orders (no client yet) and the client portal
      files/[clientId]/     # report PDFs, website picture, leads CSV (access checked, then sent)
      dashboard/ leads/ content/ ads/ website/ reports/ billing/ connect/
    admin/                  # agency admin
      clients/ clients/[clientId]/ inbox/ studio/ calendar/ ads/ leads/ reports/ orders/ settings/
    api/
      inngest/route.ts      # Inngest handler
      leads/[clientKey]/    # client-website leads (secret key + the client's domain)
      ingest/events/        # client-website click/view events (HMAC)
      webhooks/meta/        # comments, DMs, page events
      webhooks/whatsapp/
      paystack/webhook/
      oauth/meta/callback/
      oauth/google/callback/
  components/
    ui/                     # shadcn primitives
    portal/ admin/ marketing/ charts/
  server/
    db.ts                   # Prisma client
    access.ts               # requireAgencyRole(), requireClientAccess()
    access-policy.ts        # pure rules: requireSection(), canAccessOrderType()
    services/               # business logic, one file per domain
      leads.ts content.ts inbox.ts ads.ts reports.ts billing.ts clients.ts
      orders.ts names.ts scuml.ts logo-*.ts card-*.ts
    integrations/
      meta/ whatsapp/ google/ tiktok/ paystack/ resend/
      cac/ domains/ print/
    crypto.ts               # encrypt/decrypt tokens
  inngest/
    client.ts
    functions/              # one file per job (list below)
  lib/
    ai/                     # providers/ (gemini, anthropic), prompts/, one file per task
    logo/                   # logo generator, layouts, fonts, icons (shared by browser and server)
    cards/                  # card config, templates, vCard and QR content (shared by browser and server)
    validation/             # zod schemas
    utils.ts
prisma/schema.prisma
docs/                       # these six files
```

Rule: pages and route handlers call `server/services/*`; only services touch Prisma or integrations.

## Access model

- Clerk handles sign-in. Our `User` row stores `clerkId`.
- **Agency roles:**
  | Role               | Can see and do                                                                                                                                                                                         |
  | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
  | `OWNER` (Gambino)  | Everything: all clients, all sections, billing, team, settings                                                                                                                                         |
  | `MANAGER`          | Clients, inbox, ads, leads, reports for assigned clients                                                                                                                                               |
  | `CREATOR`          | Content studio and calendar for assigned clients only                                                                                                                                                  |
  | `LAWYER`           | **Service orders only**: registration and SCUML orders, customer documents for those orders, uploading final certificates, status updates. No clients, inbox, ads, leads, reports, billing or settings |
  | `DESIGNER`         | Paid service orders with a logo or business cards: the editors and files only. No payments, notes or documents, and no contact details except what is printed on the card                                                                                                                                                          |
- Section access is enforced on the server with `requireSection(user, "orders")` etc., not just by hiding menu items. A lawyer opening any other admin URL gets a 403.
- Customer documents (ID, signature, address proof) are visible only to the assigned lawyer and the OWNER; every view and download is written to `AuditLog`.
- **Service orders:** the OWNER sees every order; a LAWYER sees only orders assigned to them (`assignedLawyerId`), and any other order is a 404. Rules are in `server/services/order-access-logic.ts`. Only the OWNER assigns lawyers and sets REFUNDED or CANCELLED.
- **Client roles:** `CLIENT_OWNER`, `CLIENT_MEMBER`, via `ClientMembership`.
- Every query for client data is scoped by `clientId` through `requireClientAccess(user, clientId)`. Never query client tables without it. Lists use `clientScope(viewer)`, the same rule as a `where`.
- **Team (`/admin/team`, OWNER only, section `team`):** lists everyone with a role or a deactivated one, with what they can open, their clients (or open orders for a lawyer) and last sign-in (Clerk's, saved on `User` when it changes). The OWNER invites by email with a role (`TeamInvite`; Clerk sends the email), resends or revokes open invites, changes roles and deactivates or reactivates people. Nobody changes their own role or deactivates themselves, the team always keeps an OWNER (checked in a serializable transaction), and owners from `OWNER_EMAILS` are changed only there. Every change writes `AuditLog` (`team-invite.sent|resent|revoked|accepted`, `team.role-changed|deactivated|reactivated`).
  - Deactivating moves `agencyRole` to `deactivatedRole`, so every role check and staff list leaves them out with no extra condition. They keep their sign-in and see the portal like anyone without a role. Reactivating gives the role back.
  - On sign-in `claimTeamInvite()` gives the role of an open `TeamInvite` for one of the person's **verified** emails (a Google sign-up counts), once, before client invites are claimed.
- **Invites:** `ClientInvite` holds the invited email and role, and Clerk sends the email. On sign-in `claimInvites()` turns open invites for the person's **verified** emails into memberships, once each.
- **No membership:** `/portal` shows My orders, the setup orders placed with the person's verified emails.
- **Several clients:** the `portal_client` cookie remembers which one is open. Access is checked again on every request, so changing the cookie opens nothing. The team uses the same cookie for "View as client"; `canViewPortalPage()` limits them to what their role sees in admin, so Billing is for the OWNER.
- Portal users see only their client. Admin users see clients by role and assignment.

## Core data model (Prisma, summary)

```
User(id, clerkId, email, name, agencyRole[OWNER|MANAGER|CREATOR|LAWYER|DESIGNER]?, lastSignInAt?, deactivatedAt?, deactivatedRole?, createdAt, updatedAt)
TeamInvite(id, email (unique, lowercase), role, clerkInvitationId?, invitedByUserId?, acceptedAt?, createdAt, updatedAt)
Client(id, slug, name, industry?, plan?, status[ACTIVE|PAUSED|OFFBOARDING], feeKobo, billingCycle[MONTHLY|QUARTERLY], brandBrief JSON?,
       websiteUrl?, websiteStatus[BUILDING|LIVE|MAINTENANCE], websiteNote?, websiteNoteAt?, websiteShotKey?, websiteShotAt?,
       leadKeyHash? (unique), leadKeyHint?, ga4PropertyId?, searchConsoleSite?, analyticsSyncedAt?, analyticsProblem?, analyticsProblemAt?,
       createdAt, updatedAt)
ClientMembership(userId, clientId, role, leadEmails[EACH|DAILY|OFF])
ClientInvite(id, clientId, email, role, clerkInvitationId?, invitedByUserId?, acceptedAt?, createdAt)   # one per client + email
ClientAssignment(userId, clientId)                 # which team member works on which client
Connection(id, clientId, provider[META|INSTAGRAM|META_ADS|WHATSAPP|GOOGLE|GA4|GSC|GOOGLE_ADS|TIKTOK|WEBSITE],
           externalId, accessTokenEnc, refreshTokenEnc, expiresAt, scopes[], status)
Lead(id, clientId, name, phone?, email?, interest?, message?, channel, sourceLabel?, landingPage?, utm JSON?,
     status[NEW|CONTACTED|WON|LOST], externalRef? (unique per client), createdAt, updatedAt)
                                                   # later: gclid, fbclid, aiScore, ownerUserId, followUpAt, BOOKED
TrackEvent(id, clientId, type, page, source JSON, occurredAt)   # cookieless clicks/views from client sites
Conversation(id, clientId, channel[IG_COMMENT|IG_DM|FB_COMMENT|FB_DM|WHATSAPP], externalId, contactName, postRef?, leadId?)
Message(id, conversationId, direction[IN|OUT], text, sentAt, aiDraftId?)
AiDraft(id, clientId?, kind[REPLY|POST|REPORT|AD_NOTE|NAME_IDEAS|SCUML_CHECK|LOGO_BRIEF], input JSON, output JSON?, status[PENDING|APPROVED|SENT|REJECTED|FAILED], provider, model, costMicros, createdAt)
                                                   # clientId empty for public /start calls; SENT = shown to the visitor
RateLimitEvent(id, bucket, ipHash, createdAt)      # one hit on a rate-limited public endpoint (HMAC of the IP only)
Post(id, clientId, platforms[], format, hook, caption, mediaKeys[], pillar, scheduledAt,
     status[DRAFT|NEEDS_APPROVAL|APPROVED|SCHEDULED|PUBLISHED|FAILED|CHANGES_REQUESTED], approvalDueAt, externalIds JSON)
ContentPlan(id, clientId, month, status)
AdCampaign(id, clientId, platform, externalId, name, status)
AdStatDaily(campaignId, date, spendKobo, reach, clicks, leads)
AdRule(id, clientId?, condition JSON, action, enabled)
SiteDaily(clientId, day, sessions, users, leadEvents, phoneClicks, whatsappClicks)   # GA4, key = client + day; kept 13 months
SiteSourceDaily(clientId, day, channel, source, sessions)
SitePageDaily(clientId, day, path, views)          # top 25 pages a day
SearchDaily(clientId, day, clicks, impressions)    # Search Console
SearchQueryDaily(clientId, day, query, clicks, impressions, position)   # top 50 queries a day
SocialStatDaily(clientId, platform, date, followers, reach, engagement)
Report(id, clientId, month, status[DRAFT|PUBLISHED], headline, summary?, numbers JSON, fileKey, uploadedByUserId?, createdAt, updatedAt)   # one per client + month
ChangeRequest(id, clientId, details, status[NEW|IN_PROGRESS|DONE], requestedByUserId?, doneAt?, createdAt, updatedAt)
Subscription(id, clientId, plan, paystackCode, status, nextPaymentAt)
Invoice(id, number, clientId, item, amountKobo, billedEmail, status[DUE|PAID|CANCELLED], dueAt, paidAt?, createdByUserId?, createdAt, updatedAt)
InvoicePayment(id, invoiceId, reference (unique, glinv-…), amountKobo, status[PENDING|PAID|FAILED|MISMATCH], paidAt?, raw JSON?, createdAt, updatedAt)
AuditLog(id, actorUserId?, clientId?, action, detail JSON, createdAt)
IngestLog(id, clientId, kind, payload JSON, receivedAt, error?)
AuditRequest(id, business, whatsapp (E.164), ipHash, emailedAt?, createdAt)   # landing page audit form
```

Money is stored in **kobo** (integers). Times are stored in UTC and shown in Africa/Lagos.

## Integrations

**Client websites (Verity first)**

- **Leads:** the site's contact form posts JSON or form data to `/api/leads/<key>`. The OWNER or the client's manager makes the key in Client detail; it is shown once, stored as a SHA-256 hash, and a new key stops the old one at once.
  - Browsers may post only from the client's website domain, with or without `www`, over https (`403` otherwise, and no CORS header). A request without an `Origin` (a server) needs only the key. The key is visible in the page source, so all it can do is add leads. An unknown key is a `404`.
  - 30 leads an hour per visitor IP and 300 per client, then `429`. A filled `_gotcha` field gets the normal answer and saves nothing. An optional `id` makes a resend harmless.
  - Each saved lead sends Inngest `lead/created`.
- **Clicks and views (planned):** the site posts to `/api/ingest/events`.
  - Body: `{ id, type: "EVENT", clientId, occurredAt, data }`. Header `X-Growlinkz-Signature: sha256=<HMAC of raw body with the client's ingest secret>`.
  - Idempotent on `id`. Reject if the signature fails or the clock is off by more than 10 min. Log every request to `IngestLog`.

**Meta (Facebook, Instagram, ads)**

- Facebook Login for Business → page token + Instagram business account + ad account.
- Webhooks for comments, mentions and messages → Inngest `inbox.process-incoming`.
- Development mode first (own pages + testers). App review and business verification are needed before outside clients connect. Until then, clients add the Stereolinkz Global Services business portfolio as a partner.
- Check the current permission names in Meta's docs when building this; Instagram permissions have been renamed before.

**WhatsApp Cloud API** — client's number via embedded signup; send price lists and replies; inbound messages become conversations and leads.

**Google (website analytics)** — one Growlinkz service account, not OAuth (`server/integrations/google/`). The team adds its email (`GOOGLE_SA_EMAIL`) as a Viewer on the client's GA4 property and as a Restricted user in Search Console, then saves the property ID and site in Client detail › Connections ("Test connection" asks Google for one tiny report).

- Auth: an RS256 JWT signed with `GOOGLE_SA_KEY` (node crypto, no `googleapis` package), traded for a read-only token (`analytics.readonly`, `webmasters.readonly`), cached for its hour.
- GA4 Data API `batchRunReports` (sessions, users, channel + source, page views, key events `generate_lead`, `phone_click`, `whatsapp_click`) and Search Console `searchAnalytics.query` (daily totals, queries).
- 20 s timeout, 3 tries on 429/5xx/timeouts. 403/404 is a `GoogleAccessError`: saved on the client as `analyticsProblem` ("Data paused" in the portal, a red pill on the clients list, the reason on Client detail) and sent to Sentry once, without retrying.
- Sync: the first one backfills 13 months, later ones redo the last 5 days (Google's numbers settle over ~3 days), up to yesterday in Lagos. Each run deletes its date range and inserts again in one transaction, so repeats are harmless; days older than 13 months are deleted. Changing the property deletes the client's analytics and backfills again.
- The portal compares this month so far with the same days of last month. No sync for 3 days also shows "Data paused".
- Google Ads and Business Profile come later (Ads needs a developer token).

**Paystack** — plans + subscriptions; webhook `/api/paystack/webhook`. Today it handles setup orders (below) and invoices; `Subscription` comes later.

- **Invoices:** the OWNER makes one in Client detail; it goes to Paystack as a one-off payment. Every "Pay now" or payment link is a new `InvoicePayment` whose reference starts with `glinv-`, which is how the webhook tells invoices from orders. The invoice becomes PAID only when the signed webhook reports the exact amount in NGN. A wrong amount, a second payment or a payment for a cancelled invoice is a `MISMATCH` with a Sentry alert.

**R2 for clients** — report PDFs and website pictures go straight from the team's browser to the private bucket with a presigned PUT, then the server checks size and first bytes. `/portal/files/[clientId]/…` checks access and redirects to a 5-minute link.

**Report drafts** — `listReports()` returns published reports unless asked for drafts, and a draft's PDF opens only for the team. "Preview as client" (`/portal/reports/[month]?preview=1`, OWNER only) adds that one draft to what the client sees.

## Business setup tools

- Routes: `/start` (name & SCUML check), `/start/order`, `/start/order/success`, `/start/track` (find my order), `/start/track/[token]` (tracker), `/start/logo`, `/start/track/[token]/logo` (builder for an order) and `…/logo/[file]` (download), `/start/cards`, `/start/cards/order` (pay for cards alone), `/start/track/[token]/cards` and `…/cards/[file]`; admin `/admin/orders`, `/admin/orders/[orderId]`, `/admin/orders/[orderId]/logo`, `/admin/orders/[orderId]/cards`.
- **Name pre-check:** our own rules run first (`names-logic.ts`): Ltd names end in Limited/Ltd, a business name has more than one word, no `RestrictedWord`. CAC is only asked about names that pass, and only when `CAC_PROVIDER` is a licensed provider. With `rules` (default) the card says CAC hasn't been checked, with a copy-name button and a link to CAC's public search. Never show a name as "available". Never query or scrape CAC sites from the server (search.cac.gov.ng is behind a Cloudflare challenge).
- **Domain / handle check:** free registry RDAP for `.com.ng` and `.com` in parallel, 5 s timeout, "Couldn't check" on any failure. Instagram is a link to the suggested handle only; we never request it.
- **Providers:** `server/integrations/cac/` holds the `CacProvider` interface, a mock used by tests only, and a Dojah/Prembly stub (not built; add a timeout, 30-day cache and daily limit with it). `server/integrations/domains/` is the RDAP lookup.
- **Name ideas:** `lib/ai/suggest-name-ideas` returns ideas with a meaning and a 1–10 rating; each must pass our naming rules. Cached 30 days in `NameIdeasCache`; 3 AI requests per hour per IP hash (cached ideas are free); `AI_DAILY_LIMIT` across all visitors. If AI fails or a limit is reached, the page says so and own-name checks still work.
- **SCUML check:** rules only, no AI. `matchScumlCategory` in `server/services/scuml-logic.ts` finds keywords from active `ScumlCategory` rows in the description: any case, whole words plus common endings (short words only take plurals and a few safe endings, so "car" never matches "care"). Most mentions wins, then first mentioned; an incorporated trustee with no match counts as an NGO. A match shows the SCUML card as guidance; no match shows no card and no "not required" message. Either way the result is saved. The list is inserted by a migration, not `db:seed`, so re-seeding can't undo admin edits.
- **NameCheck record:** every "Check both names" is saved with the description, names, type, rules result and SCUML category (or null). The `lawyerOverride*` fields are for the lawyer's decision; the screen comes with `/admin/orders`.
- **Logo builder (`/start/logo`):** no image-generation AI. Keyword rules (`lib/logo/brief.ts`, same matcher as SCUML) turn the description into an industry and a feel. Only if they find no industry, one AI text call picks from fixed lists (`lib/ai/read-logo-brief`, no retry; cached 30 days in `LogoBriefCache`; 5 per hour per IP hash; counts towards `AI_DAILY_LIMIT`); if that fails, general icons are used. `generateLogos()` is a seeded shuffle over fonts, 12 palettes, icons and 4 layouts: same request, same logos, 12 per page, 10 pages, no repeats.
- **One drawing, two outputs:** `composeLogo()` turns a `LogoConfig` into plain shapes and text. The browser draws it as live SVG text in the web font, with a watermark; the server (`logo-render.ts`) turns the text into outlines. Letter widths and kerning come from `lib/logo/data/font-metrics.json`, so both match. `pnpm logo:assets` rebuilds the fonts, metrics and icons from pinned versions; licences are in `public/logo-fonts/LICENSES.txt`.
- **Watermark and clean files:** `hasPaidLogo()` (order paid and not refunded or cancelled, items include `LOGO` or `STARTER`) is the one rule. `makeLogoFiles()` is the only caller of the outline renderer and checks it first; every download checks it again, then redirects to a 5-minute signed R2 link (`orders/<id>/logo/v<version>/…`). The watermark on live previews is a deterrent: someone technical can remove it from the page, but the outlined files never leave the server before payment.
- **Logo and orders:** the builder saves a `LogoDesign` draft with a random id. Ordering copies it onto the order, so later edits to the draft change nothing that was bought. With a name check it goes to `/start/order?check=…&logo=…`, otherwise to `/start/order?logo=…`, which sells the logo on its own. From the tracker, `/start/track/[token]/logo` uses a logo already bought, or sells one: a second `Payment` whose `addOn` holds the items. The webhook adds them to the order only when that payment is confirmed, and leaves the order's status alone; a duplicate, wrong amount or refunded order is a `MISMATCH` with an alert. Once chosen and paid for, only the team can change the logo.
- **Branding-only orders:** a logo, business cards or both can be ordered without a registration. `hasRegistration(items)` in `lib/service-catalog.ts` is the one rule; `priceOrder(null, …)` prices them. The name typed at checkout is `Order.firstName`; `backupName`, `businessType` and `nameCheckId` are null and `description` is empty. They need no documents or lawyer, and only take the statuses PAID, COMPLETED, REFUNDED and CANCELLED. The tracker shows Paid → Files ready. Once every design on the order is delivered, `recordFilesReady()` (`files-ready.ts`, used by both file jobs) sets it to COMPLETED and the customer gets the "Files ready" email. It locks the order row first, because the logo and the card are made at the same time. "Also register this business with CAC" goes to `/start?logo=…`, the only way from there into the name check.
- **Logo admin:** `/admin/orders/[orderId]/logo`, for OWNER and DESIGNER. Saving raises the version, writes `AuditLog` (`logo.replaced`, before and after) and makes every file again; saving unchanged is also the way to retry.
- **Business cards (`/start/cards`):** no image AI. A `CardConfig` (`lib/cards/config.ts`) holds the details, one of 8 templates, the size (3.5 × 2 in or 90 × 55 mm), colours, font, QR choice and either the customer's logo or just the business name. `composeCard()` draws both sides in tenths of a millimetre from the cut line, with backgrounds running 3 mm past it, using the logo's `Drawing` pieces; the preview crops at the cut. Long details wrap or shrink to stay inside the safe area.
- **QR codes:** made on the server (`card-qr.ts`), for the preview through the `makeCardQr` action (short validated input, nothing stored, so no rate limit). WhatsApp (`wa.me` plus optional text), vCard 3.0, website or Instagram. A very full contact code leaves out the address, then the title and website, so its squares stay at least 0.32 mm; the `.vcf` file keeps everything.
- **Card files:** `makeCardFiles()` is the only caller of the clean renderer. `canExportCard()` is the rule: order paid and not refunded or cancelled, items include `BUSINESS_CARD` or `STARTER`, and, if the card has a logo on it, the logo is paid for too (the PDF holds the clean logo). Files: a two-page PDF (trim and bleed boxes, crop marks outside the bleed, text as outlines, RGB), a 300 dpi PNG of each side at the cut size, and a `.vcf`. R2 keys are `orders/<id>/cards/v<version>/…`; downloads check the rule again and redirect to a 5-minute link. The watermark has the same limits as on logos.
- **Cards and orders:** the builder saves a `BusinessCardDesign` draft. `/start/cards/order` makes a branding-only order: a name-only card needs `BUSINESS_CARD`, a card with a logo also needs `LOGO`. From a tracker, `/start/track/[token]/cards` uses what was bought or sells the rest as an add-on (`add-on-payments.ts`, shared with logos), always with the order's own logo.
- **Card admin:** `/admin/orders/[orderId]/cards`, like the logo screen: OWNER and DESIGNER, new version, `AuditLog` (`card.replaced`), files made again.
- **Terms:** `termsFor(items)` in `config/order-terms.ts` returns one set per kind of item (registration, logo, cards; the Starter bundle has all three plus `BUNDLE_TERMS`), for checkouts and add-ons alike. One box accepts every set shown; a service added afterwards unticks it. The page sends the versions it showed and `requireAcceptedTerms()` refuses unless they are the current ones for every item. `Order.termsVersion` holds them joined with `+` (`2026-12-08+logo-…+cards-…`); when an add-on is paid for, the webhook adds its versions (the time they were accepted stays in `Payment.addOn`).
- **Starter price split:** at checkout `withBundleSplit()` (`bundle-prices.ts`) adds `parts: [{ key, label, priceKobo }]` to the Starter item in `Order.items`: each part's own `ServicePrice`, scaled to the bundle's price in whole naira, adding up to it exactly. It is saved with the order, so later price changes don't move it. If a part's price is missing the order goes through without a split and Sentry gets a warning. Starter orders from before 2026-12-11 have none.
- **Refundable amounts:** `refundsFor()` (`lib/refunds.ts`) applies the refund terms to each item or bundle part, and the admin order page shows the result on paid orders. Logo and cards: in full until their files were first made, then nothing. Registration and SCUML: only when both names are rejected, up to the price, less CAC charges (which we don't store). It only informs: refunds are made by hand in Paystack.
- **Nightly clean-up:** the Inngest cron `delete-old-card-drafts` (3am Lagos) keeps no contact details of people who never paid for longer than 30 days.
  - `eraseUnpaidOrders()`: orders still unpaid 30 days after they were made become CANCELLED, with name, email and phone set to `deleted` and the free-text description emptied. Their card copy is deleted. Items, totals, dates and business names stay for reporting. The customer is not emailed, and the order can't be reopened. Orders with a PAID or MISMATCH payment are never touched. A late payment for an erased order raises the usual "not awaiting one" alert.
  - `NameCheck` has no contact columns; its description is emptied once every order made from it is erased.
  - `deleteOldCardDrafts()`: cards nobody paid for, 30 days after their last change (loose drafts and abandoned add-ons).
  - Both leave counts in the Inngest run and as Sentry breadcrumbs, which Sentry shows only on an error in the same run.
- `card-store.ts` treats a missing `BusinessCardDesign` table as "no card", so order pages still open on a preview database that hasn't been migrated.
- **Tracker:** `/start/track/<trackingToken>`. The token (64 hex characters, 256 random bits from Postgres's `gen_random_uuid()`, set by a column default) is the only key; order numbers and ids never open it. It is in the receipt email, behind "Track your order" on the success page, and in every status email. An unknown or malformed token gets a real `404` from Proxy (`src/proxy.ts`, one indexed lookup via `tracking-tokens.ts`), because with Cache Components the page's own `notFound()` runs after the shell has been sent with a 200; the page keeps `notFound()` as a backstop. Every `/start/track*` response carries `X-Robots-Tag: noindex, nofollow` (`next.config.ts`). The page shows the steps Paid → Documents needed → Lawyer reviewing → Name filed with CAC → Name approved/rejected → Registration filed → Certificate ready → Completed (dates from `OrderUpdate`, Lagos time), public updates only, and "What we need from you" while the status is DOCUMENTS_NEEDED. `/start/track` takes an order number + email and, if they match a paid order, emails the link to the order's address (Inngest `order/tracker-link-requested`, 5 tries an hour per IP, one email per order per hour); the page answer is the same either way.
- **Names:** `firstNameDecision` / `backupNameDecision` hold CAC's answers. Rejecting the first choice switches the order to the backup name (`activeName()` in `lib/order-status.ts`); rejecting the backup too means agreeing a new name with the customer. Name decisions can only be recorded while the order is NAME_FILED.
- **Documents:** customer uploads go to a private R2 bucket (`server/integrations/r2/`, signed with `aws4fetch`). The tracker asks for a 10-minute presigned PUT bound to the file's type (JPG, PNG or PDF; 10 MB max), the browser uploads straight to R2, then the server checks the stored size and the file's first bytes and deletes anything that fails. Viewing goes through `/admin/orders/[orderId]/documents/[documentId]`, which checks access, writes `AuditLog` (`order-document.viewed`, or `order-document.view-denied`), then redirects to a 5-minute presigned GET. No public URLs. Without the four `R2_*` variables uploads are off and the card says "Send on WhatsApp". Which documents an order needs is in `lib/order-documents.ts` (placeholder until the lawyer confirms).
- **Status changes:** every status change (and name decision) writes a public `OrderUpdate` and sends Inngest `order/status-changed`; `send-order-status-email` emails the customer the new status, its public message and the tracker link, once per update. Internal notes (`public = false`) never reach the tracker or an email. Public notes show on the tracker but are not emailed.
- **No document replicas:** never generate sample or lookalike CAC/SCUML certificates. Real certificates are uploaded by the lawyer and downloaded from the order page.
- **Order & pay:** `/start/order?check=<NameCheck id>` (or `?logo=<LogoDesign id>` for a logo on its own) takes names and business details from the saved check, and prices from `ServicePrice`. The browser's total is only compared, never charged. Each attempt creates an `Order` and a `Payment`, then redirects to Paystack. No account is needed.
- **Payment webhook:** `/api/paystack/webhook` checks the signature, then records each reference once. The order becomes `PAID` only if the amount equals its total in NGN; otherwise the payment is `MISMATCH` and Sentry is alerted. Then Inngest `order/paid` sends the receipt and the notice to `OWNER_EMAILS`. Returning to the success page never marks an order paid: it polls `GET /api/orders/payment-state` (our database only) every 2s for up to 60s. On load it also asks Paystack once whether the checkout failed or was abandoned, because no webhook tells us.
- **Prices:** the OWNER edits them at `/admin/settings/prices`; every save writes `AuditLog` (`service-price.updated`, before and after). With a live key, prices the OWNER never saved are not sold.
- Tables: `ServicePrice(id, key, label, description, priceKobo, active, depositPercent?, sortOrder, updatedByUserId?, createdAt, updatedAt)`, `Order(id, number, customerName, customerEmail, customerPhone, firstName, backupName?, businessType?, description, scumlCategoryId?, items JSON [{key, label, priceKobo, parts?}], totalKobo, status[PENDING_PAYMENT|PAID|DOCUMENTS_NEEDED|LAWYER_REVIEWING|NAME_FILED|NAME_APPROVED|NAME_REJECTED|REGISTRATION_FILED|CERTIFICATE_READY|COMPLETED|REFUNDED|CANCELLED], nameCheckId?, termsVersion, termsAcceptedAt, receiptSentAt?, ownerNotifiedAt?, trackingToken (unique), firstNameDecision[APPROVED|REJECTED]?, backupNameDecision[APPROVED|REJECTED]?, assignedLawyerId?)`, `Payment(id, orderId, provider, reference, amountKobo, status[PENDING|PAID|FAILED|MISMATCH], paidAt?, raw JSON?, addOn JSON?)`, `LogoDesign(id, orderId? (unique), customerEmail?, config JSON, status[DRAFT|PAID|DELIVERED], version, files JSON?, createdAt, updatedAt)`, `BusinessCardDesign(id, orderId? (unique), customerEmail?, config JSON, status[DRAFT|PAID|DELIVERED], version, files JSON?, createdAt, updatedAt)`, `LogoBriefCache(key, brief JSON, createdAt)`, `OrderDocument(id, orderId, kind[GOVERNMENT_ID|PASSPORT_PHOTO|SIGNATURE|PROOF_OF_ADDRESS], fileKey (unique), contentType, sizeBytes, uploadedBy, status[PENDING|UPLOADED], uploadedAt?, createdAt)`, `OrderUpdate(id, orderId, kind[STATUS|NOTE|NAME_DECISION|ASSIGNED|SCUML_OVERRIDE], status?, message?, public, authorUserId?, emailedAt?, createdAt)`, `ScumlCategory(id, slug, name, keywords[], source, active, status[PENDING_LAWYER_APPROVAL|APPROVED])`, `RestrictedWord(id, word, status[PENDING_LAWYER_APPROVAL|APPROVED])`, `NameCheck(id, description, businessType[BUSINESS_NAME|LTD|TRUSTEE], firstName, backupName, rulesResult JSON, scumlCategoryId?, scumlBasedOn?, lawyerOverrideDecision[REQUIRED|MAY_BE_REQUIRED|NOT_REQUIRED]?, lawyerOverrideCategoryId?, lawyerOverrideNote?, lawyerOverrideByUserId?, lawyerOverrideAt?, createdAt)`, `NameIdeasCache(key, ideas JSON, createdAt)`, `LogoProject(id, customerId, brief JSON, options JSON, chosen, paid)`.

## Background jobs (Inngest)

| Function                           | Trigger                                                                             |
| ---------------------------------- | ----------------------------------------------------------------------------------- |
| `inbox.process-incoming`           | Meta / WhatsApp webhook event → store message → AI draft → auto-send if rule allows |
| `content.publish-post`             | At `scheduledAt` for each SCHEDULED post; retry 3×, then FAILED + alert             |
| `content.auto-approve`             | `approvalDueAt` passed with no response → APPROVED                                  |
| `content.generate-plan`            | Team presses "Generate plan"                                                        |
| `sync.meta-insights`               | Daily 05:00 Lagos                                                                   |
| `sync.ads`                         | Daily + every 6 h for rule checks                                                   |
| `ads.check-rules`                  | After each ads sync → alerts or actions                                             |
| `sync-all-website-analytics`       | Daily 04:00 Lagos → `analytics/client.sync` for every client with GA4 or Search Console set |
| `sync-website-analytics`           | `analytics/client.sync` (daily job or "Refresh now", 4 an hour per client) → GA4 + Search Console days; one at a time per client, 3 at once overall |
| `reports.draft-monthly`            | 1st of month 06:00 Lagos → draft every active client's report                       |
| `connections.check-expiry`         | Daily → alert 7 and 3 days before tokens expire                                     |
| `leads.follow-up-reminders`        | Hourly → overdue follow-ups to the owner                                            |
| `send-order-status-email`          | `order/status-changed` → email to the customer with the tracker link (public text only); WhatsApp later |
| `send-tracker-link-email`          | `order/tracker-link-requested` → tracker link to the order's own email              |
| `make-logo-files`                  | `order/paid`, `order/add-on-paid` or `logo/files-requested` → the paid logo's SVG, PNG, favicon and avatar to R2; does nothing unless the order is paid and has a logo |
| `make-card-files`                  | `order/paid`, `order/add-on-paid` or `card/files-requested` → the paid card's PDF, PNGs and vCard to R2; does nothing unless the card (and the logo on it) is paid for |
| `send-lead-emails`                 | `lead/created` → email to the client's people who chose "Every new lead"            |
| `send-lead-digests`                | Daily 07:00 Lagos → yesterday's leads to people who chose "One summary a day"       |
| `send-add-on-paid-emails`          | `order/add-on-paid` → receipt to the customer, notice to `OWNER_EMAILS`             |

## AI layer (`lib/ai`)

- **Provider-agnostic.** Task code calls one interface, `AiProvider.generateJson({ system, user, schema, maxTokens })`. Providers live in `lib/ai/providers/` (`gemini.ts`, `anthropic.ts`); `AI_PROVIDER` picks one (default `gemini`). Model names and prices are constants in `lib/ai/config.ts` (Gemini: `gemini-3.5-flash-lite`; Anthropic: `claude-haiku-5-5`, low effort).
- One function per task: `suggestNameIdeas`, `readLogoBrief`, later `draftReply`, `draftPostPlan`, `draftReportSummary`, `draftAdNote`, `scoreLead`.
- Prompts live in `lib/ai/prompts/*.md`, provider-neutral, with the client's brand brief, prices and FAQ as context where relevant. Each change gets a line in `prompts/CHANGELOG.md`.
- The provider is asked for JSON with a schema, and every output is still parsed with Zod plus task rules; invalid output is retried once, then marked FAILED.
- Every call is saved as an `AiDraft` with provider, model and cost (micro-dollars, summed over the retry). Public `/start` AI calls are capped at `AI_DAILY_LIMIT` per rolling 24 h; past the cap, only cached answers are served.
- **Never** generate comments or engagement on posts. Replies only answer real incoming messages.
- Auto-send only for rules the agency enabled (prices, thank-you, FAQ), per client.

## Security

- OAuth tokens and ingest secrets are encrypted at rest (AES-256-GCM, key in `ENCRYPTION_KEY`).
- Webhooks: verify Meta `X-Hub-Signature-256`, Paystack signature, HMAC for client sites.
- Rate-limit public endpoints (audit form, ingest, `/start` name checks 10 per hour per IP, AI name ideas 3, AI logo briefs 5 and logo and card saves 60 each per hour per IP, tracker lookups 5 and document uploads 30 per hour per IP, client leads 30 per visitor IP and 300 per client per hour, change requests 20 per user per hour, stored in `RateLimitEvent`).
- `AuditLog` for sign-ins to client accounts, sends, budget changes, role changes.
- Personal data: store only what's needed; client agreement covers us as data processor (NDPA).

## Checks on every PR

`.github/workflows/checks.yml` runs `next typegen`, typecheck, lint and the unit tests. It uses no secrets and no database: it writes a placeholder `.env.test` whose host can't exist, so a unit test that tried to reach a database would fail. Run `pnpm test:e2e` locally.

## Environments

`local` (Neon branch, Inngest dev server), `preview` (Vercel preview + Neon branch per PR), `production`.

Four databases, one Neon branch each. Never point one environment at another's database.

| Database   | Used by                                 | Env file / where it's set        | Migrations                                                                   | Seed / reset                                                                      |
| ---------- | --------------------------------------- | -------------------------------- | ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| dev        | `pnpm dev`, `pnpm build` locally        | `.env.local`                     | `pnpm db:migrate` (`migrate dev`)                                            | `pnpm db:seed`                                                                    |
| test       | Vitest, Playwright, `test:db:*` scripts | `.env.test` (never `.env.local`) | `pnpm test:db:migrate`                                                       | `pnpm test:db:seed`; `pnpm test:db:reset` wipes and re-seeds the test branch only |
| preview    | Vercel preview deployments              | Vercel env (Preview)             | Not on build; run `prisma migrate deploy` by hand against the preview branch | Never reset                                                                       |
| production | the live site                           | Vercel env (Production)          | `prisma migrate deploy` on build                                             | Never reset or seed with demo data                                                |

**Domain:** the live site is `https://www.growlinkz.com` (`src/config/site.ts`). `getSiteUrl()` returns it whenever `VERCEL_ENV=production`, so canonical URLs, the sitemap, robots, OG image, email links and the lead-form snippet can't point anywhere else. `next.config.ts` sends `growlinkz.com` and `growlinkz.vercel.app` there with a permanent (308) redirect, except `/api/*`: lead forms, the Paystack webhook and Inngest post there and don't follow redirects. Preview addresses aren't redirected. Paystack's return address comes from the request, so it is the address the customer is on. Every email has `Reply-To: hello@growlinkz.com`.

**Build** (`prisma/build.mjs`, run by `pnpm build`): always `prisma generate`; `prisma migrate deploy` only when `VERCEL_ENV=production`. Previews and local builds never migrate a database.

**Test safety guard** (`test/env.mts`): Vitest, Playwright and the `test:db:*` scripts load `.env.test` only, print the Neon endpoint they will use (`Test database: Neon endpoint ep-…`), and fail hard unless `DATABASE_URL` (and `DIRECT_URL`, if set) are on the endpoint of `ALLOWED_TEST_DB_HOST`, and that endpoint is not the dev one (read from `.env.local`) or listed in `PROTECTED_DB_HOSTS`. Databases are compared by Neon endpoint ID (`ep-…`), so pooled and direct hosts of one branch match. `prisma.config.ts` and `prisma/seed.ts` load env through `prisma/load-env.ts`: with `ENV_FILE=.env.test` (set by `test/db-command.ts`) or `NODE_ENV=test` they read `.env.test` behind the same guard and never `.env.local`; otherwise they use `.env.local` (dev). Playwright runs its own production build on port 3100 with `NODE_ENV=test` and never reuses a running dev server.

## Environment variables

```
DATABASE_URL, DIRECT_URL
CLERK_SECRET_KEY, NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
OWNER_EMAILS                # comma-separated; these users get agencyRole OWNER on sign-in
INNGEST_EVENT_KEY, INNGEST_SIGNING_KEY
AI_PROVIDER                 # gemini (default) | anthropic
GEMINI_API_KEY              # needed when AI_PROVIDER=gemini
ANTHROPIC_API_KEY           # needed when AI_PROVIDER=anthropic
ENCRYPTION_KEY
META_APP_ID, META_APP_SECRET, META_WEBHOOK_VERIFY_TOKEN
WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID
GOOGLE_SA_EMAIL             # service account clients add as Viewer in GA4 / Search Console; shown in admin
GOOGLE_SA_KEY               # its JSON key file, base64; server only. Unset = no analytics sync
GOOGLE_ADS_DEVELOPER_TOKEN  # later, with Google Ads
PAYSTACK_SECRET_KEY         # sk_test_… or sk_live_…; also signs webhooks. Empty = order on WhatsApp
CAC_PROVIDER                # rules (default: no CAC lookup) | dojah | prembly (stubs, not built)
AI_DAILY_LIMIT              # public AI requests (name ideas, logo briefs) per 24 h, all visitors; default 200, 0 = off
RESEND_API_KEY
AUDIT_TEAM_EMAIL            # comma-separated inboxes for new audit requests
AUDIT_FROM_EMAIL            # sender; default Growlinkz <onboarding@resend.dev> until a domain is verified
IP_HASH_SECRET              # HMAC key for hashing IPs used in rate limiting
R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET   # private bucket for customer documents, logo and card files; unset = uploads off ("Send on WhatsApp") and paid logos and cards wait
SENTRY_DSN
NEXT_PUBLIC_GA4_ID, NEXT_PUBLIC_META_PIXEL_ID   # optional; load only after cookie consent
NEXT_PUBLIC_APP_URL         # links in emails, metadata and snippets; ignored in production, which is always https://www.growlinkz.com
NEXT_PUBLIC_WHATSAPP_NUMBER # digits only (e.g. 2348012345678); "Register it with us" on /start opens wa.me with the chosen names

# .env.test only (see Environments)
ALLOWED_TEST_DB_HOST        # endpoint (ep-…) or host of the test Neon branch; tests refuse any other database
PROTECTED_DB_HOSTS          # optional, comma-separated preview/production endpoints or hosts to refuse too
```
