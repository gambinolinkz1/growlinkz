# Growlinkz — Project Overview

## What it is
Growlinkz is the platform behind Growlinkz, a Lagos growth agency (a trading name of Stereolinkz Global Services Ltd). The agency builds websites, grows social pages, runs Meta and Google ads, automates replies and lead capture, and reports results. It also helps new businesses start: name check, CAC and SCUML registration (through the team's lawyer), logo and business cards. The platform is the one place where:

- **Clients** (business owners) see their leads, ads, content, website health and monthly reports, approve posts, and pay.
- **The agency team** (3–4 people) runs every client from one admin: content, posting, replies, ads, leads and reports, with AI doing most of the drafting.
- **New business owners** check a name, find out if they need SCUML, order registration, make a logo and business cards, then move on to a website and a growth plan.

Promise to clients: "We grow the business, not just the page — and show you where every customer came from."

## Who uses it
| User | What they need |
|---|---|
| Client owner (e.g. Verity Homes) | See leads by source, approve posts, see ad results, request website changes, read reports, pay |
| Agency owner (Gambino) | Overview of every client, revenue, team load, AI alerts, billing, settings |
| Agency manager | Inbox, leads follow-up, ads checks, reports |
| Agency creator / freelancer | Content studio and calendar for assigned clients only |
| Lawyer | Service orders only: registration and SCUML orders, customer documents for those orders, final certificates |
| Designer (later) | Logo and business card orders only |
| New business owner (public) | Name & SCUML check, order and pay, track registration, logo builder, card creator |

## The 5 parts of the product
1. **Marketing site** — the Growlinkz landing page: services, our work, client portal preview, pricing, FAQ, free audit form, "Start a business" link.
1b. **Business setup tools** — Name & SCUML check (first choice + backup, name ideas, CAC pre-check, domain and handle check), Order & pay, Registration tracker, Logo builder, Business card creator (with QR code).
2. **Client portal** — Dashboard, Leads, Content & approvals, Ads, Website, Reports, Connected accounts (sign up & connect), Billing.
3. **Agency admin** — All clients, Client detail, Smart inbox, Content studio, Calendar, Ads manager, Leads, Reports, Service orders, Team & settings.
4. **Integrations + workers** — Meta (Facebook, Instagram, ads), WhatsApp Cloud API, Google (GA4, Search Console, Ads, Business Profile), TikTok (later), client-website tracking, Paystack, AI model, email.

## Core flows
1. **Plug in:** client signs up → connects Facebook/Instagram (one button), WhatsApp, Google, and website tracking.
2. **Leads:** every enquiry from ads, posts, comments, DMs, Google and the client's website lands in one Leads table with its exact source.
3. **Content:** AI drafts a month of posts from the client's brand brief → team edits → client approves (auto-approves after 48h) → scheduler publishes.
4. **Replies:** real comments and DMs arrive by webhook → AI drafts a reply in the client's voice → simple ones auto-send (if enabled), others wait for one-tap approval → interested people go to WhatsApp and become leads.
5. **Ads:** read campaign results daily → AI flags rising costs and winners → team applies changes (automatic budget changes are off by default).
6. **Reports:** on the 1st, AI drafts every client's monthly report from live data → team reviews → sent to client.
7. **Billing:** monthly or quarterly plans via Paystack; ad spend is always paid by the client directly to Meta/Google.
8. **Start a business:** check names → see if SCUML is needed → order and pay → lawyer files with CAC (and SCUML) → customer tracks every step and downloads the real certificates → logo builder → business cards → website → growth plan.

## Plans (from the service packages)
| Plan | Fee / month | Main limits |
|---|---|---|
| Starter | ₦150,000 | 2 platforms, 12 posts (4 reels), boosting 2 posts |
| Growth | ₦300,000 | 3 platforms, 20 posts (10 reels), Meta ads + retargeting, lead dashboard |
| Scale | ₦550,000 | 4 platforms, 30 posts (16 reels), Meta + Google ads, landing pages |
| Ads only | ₦100,000 or 15% of spend | Ads management only |
| Social only | ₦120,000–₦220,000 | Content + community only |
Quarterly billing saves 10%. 3-month minimum.

**Launch kit and add-ons (one-off):** CAC business name / company registration, SCUML registration, logo + brand kit, business card files (print later), trademark check. Prices: `[from lawyer and designer]`. Registration work is done and signed off by the team's CAC-accredited lawyer; Growlinkz takes the order and payment under a written fee-split agreement.

## Rules the product must never break
- **No fake engagement.** No bots that post fake comments, likes or follows. AI only replies to real people.
- **Client owns their accounts.** We use official logins (OAuth) or partner access, never passwords.
- **Ad money is never held by us.** Clients pay Meta/Google directly.
- **Client data is isolated.** One client can never see another client's data.
- **No fake documents.** Never generate sample or lookalike CAC/SCUML certificates. Show a plain "what you'll receive" list; customers get the real certificates from the lawyer.
- **Guidance, not legal advice.** Name pre-checks and SCUML results are labelled as guidance; the lawyer confirms. CAC confirms names at reservation.
- **Least access.** Each role sees only its sections; the lawyer sees only service orders.

## Design reference
Full mockup (landing page, 17 app screens, 5 business setup screens): https://claude.ai/artifact/WotSmUF8oCcYKYjoYkY3RL
See `ui-context.md` for tokens and screen-to-route mapping.

## First real client
Verity Homes (verityhomes.ng) — already sends leads with source fields; will be connected first and used as the first case study.

## Out of scope for v1
Native mobile app, TikTok ads, public API, multi-agency white-label resale, LinkedIn/YouTube posting.
