# Growlinkz — design screens

Static HTML copies of every screen on the Growlinkz design canvas, for building the real pages.

- **Live canvas (source of truth):** https://claude.ai/artifact/WotSmUF8oCcYKYjoYkY3RL
- **Start here:** open `index.html` in a browser to click through every screen.
- **Tokens and rules:** see `docs/ui-context.md`.

## How to use these files

- Each page shows the screen in its **first state**. Buttons, tabs and toggles are drawn but do not work here; the "Interactions" column below says what each one should do.
- Copy the layout, spacing, colours and copy. Rebuild with Tailwind + shadcn/ui components in the app; do not paste these inline styles into components.
- All numbers and names are **sample data**. Fields in [brackets] are placeholders to fill with real content.
- When the canvas changes, these files are re-exported. If a file and the canvas disagree, the canvas wins.

## Screens

| File | Route in the app | Interactions to build |
|---|---|---|
| **Marketing site** | | |
| `landing.html` | `/` | Headline word rotates (customers / leads / sales / followers); "new lead" card changes every few seconds; services marquee scrolls; Our work filter (All / Websites / Apps & backends); Services tabs; pricing Monthly / Quarterly toggle (−10%); FAQ accordion; hover lift on cards. |
| **Client portal** | | |
| `portal/connect.html` | `/portal/connect` | Each connect button turns the card into "Connected" and moves the progress bar. **Today:** "Coming soon". |
| `portal/dashboard.html` | `/portal/dashboard` | **Differs from the mockup:** website status, leads, latest report, open orders and next invoice; no charts, AI summary or connected accounts yet. |
| `portal/leads.html` | `/portal/leads` | Status filter tabs (All, New, Contacted, Won, Lost). **Differs from the mockup:** those statuses instead of Inspection booked and Closed; adds search, CSV export and email choices. |
| `portal/content.html` | `/portal/content` | Approve / Request change on each post card updates its state and the pending count. **Today:** "Coming soon". |
| `portal/ads.html` | `/portal/ads` | **Today:** "Coming soon". |
| `portal/website.html` | `/portal/website` | **Differs from the mockup:** address, status, a picture the team uploads, last update and change requests; no traffic, speed or rankings yet. |
| `portal/reports.html` | `/portal/reports` | **Differs from the mockup:** the numbers are the ones the team types in, with the PDF to view or download. |
| `portal/billing.html` | `/portal/billing` | **Differs from the mockup:** one-off invoices paid with Paystack; no saved card, plan change or invoice PDF. |
| **Agency admin** | | |
| `admin/clients.html` | `/admin/clients` | **Differs from the mockup:** adds "Add client"; no health flags yet. |
| `admin/client-detail.html` | `/admin/clients/[clientId]` | **Differs from the mockup:** forms for details, people, website, lead key, reports and invoices; no connections, brand brief or activity yet. |
| `admin/inbox.html` | `/admin/inbox` | Click a conversation to open it; Approve and send moves the AI draft into the thread; auto-reply rule toggles. **Today:** change requests only. |
| `admin/studio.html` | `/admin/studio` | Client chips switch the brand brief; Generate January plan fills the drafts; Send to client for approval. |
| `admin/calendar.html` | `/admin/calendar` | Client filter chips. |
| `admin/ads.html` | `/admin/ads` | — |
| `admin/leads.html` | `/admin/leads` | Filter tabs (All, Hot, Needs follow-up, Won). |
| `admin/reports.html` | `/admin/reports` | Click a client to see its draft; Draft all with AI; Approve and send. |
| `admin/settings.html` | `/admin/settings` | AI control toggles. |
| **Business setup** | | |
| `start/name-check.html` | `/start` | Tabs: I have names / Suggest names; tapping a name idea sets first choice, then backup; result cards update. **Differs from the mockup:** the SCUML card shows only when a category matches (no "not required" state); pills say "Follows naming rules" / "Needs attention" because CAC isn't searched; each card has Copy name + Search CAC yourself; Instagram is a link only. |
| `start/order.html` | `/start/order` | Logo and business card add-ons can be ticked; price breakdown updates. |
| `start/tracker.html` | `/start/track/[token]` | Upload buttons mark documents as uploaded. **Differs from the mockup:** steps follow the order statuses (Paid → … → Completed); the documents card shows only while documents are needed; "Your business journey" and the estimated date are not built yet. |
| `start/logo.html` | `/start/logo` | Pick a logo idea and a colour palette; card and Instagram previews update. **Differs from the mockup:** ideas are drawn by rules, 12 at a time; picking one opens an editor (name, tagline, font, colours, icon, layout, spacing); previews are white, dark, shop sign and phone instead of a business card and Instagram; "Add to order" replaces "Get my brand kit". "Make a business card" opens `/start/cards` with the logo. "Have a designer polish it" is not built yet. |
| `start/cards.html` | `/start/cards` | Pick a design; QR on/off, what it opens, front or back; finish and quantity chips; summary updates. **Differs from the mockup:** files only, so no finish, quantity or "Order print"; sizes are 3.5 × 2 in and 90 × 55 mm instead of 85 × 55; 8 designs instead of 4; adds Instagram, colours, font, "just my business name" and "Scan to test"; the tagline field shows only without a logo (a logo has its own). |

## Not designed yet

- `/admin/orders/[orderId]/logo` — the designer's logo editor. Reuses the `/start/logo` builder on the admin background.
- `/admin/orders/[orderId]/cards` and `/start/cards/order` — reuse the card creator and the order page's cards.
- `/admin/orders` — Service orders (the lawyer's only screen). Built from the admin tokens (white cards on `bg-admin`, status pills, data table) until it is designed.
