# Growlinkz — UI Context

Design source of truth: the Growlinkz canvas (landing page, 17 app screens, 5 business setup screens)
https://claude.ai/artifact/WotSmUF8oCcYKYjoYkY3RL
Static HTML copy of every screen: `/design` in the repo (open `design/index.html`; `design/README.md` maps each file to its route and lists the interactions to build).
When a screen here and the canvas disagree, the canvas wins. Ask before inventing new patterns.

## Look in one line
Clean, confident, growth-green. Off-white backgrounds, deep green-black ink, lime accent, rounded cards, lots of white space. No gradients, no emoji icons, no stock "AI" visuals.

## Colour tokens
| Token | Hex | Use |
|---|---|---|
| `ink` | `#0F1B14` | Main text, dark sections, primary dark buttons, client sidebar |
| `ink-2` | `#2C3A32` | Secondary text on light, nav links |
| `muted` | `#55625A` | Labels, captions, table headers |
| `bg` | `#F6F7F2` | Portal and marketing background |
| `bg-admin` | `#EEF0EA` | Admin background |
| `surface` | `#FFFFFF` | Cards, tables |
| `border` | `#E2E6DC` | Card and table borders |
| `border-strong` | `#C9D1C2` | Outline buttons, inputs |
| `green` | `#1E7A3A` | Primary actions, positive numbers, links |
| `green-dark` | `#135C2A` | Hover, text on light green |
| `lime` | `#A7E08A` | Accent on dark, active nav (portal), highlights |
| `green-soft` | `#E3F5D6` | "New", success pills |
| `amber` | `#F4C542` / soft `#FFF1C7` / text `#6B4E00` | Needs approval, warnings |
| `blue-soft` | `#DDE7FF` / text `#1D3F99` | Booked / informational |
| `red-text` | `#A33A1F` / soft `#FBE4DC` | Bad numbers, overdue, errors |
| `meta` | `#1877F2` | "Connect with Facebook" only |
| `whatsapp` | `#25D366` | "Move to WhatsApp" only |

Marketing site extras (from the landing canvas):

| Token | Hex | Use |
|---|---|---|
| `ink-3` | `#3E4B44` | Body copy on light marketing sections |
| `ink-soft` | `#1B2B21` | Floating "new lead" card on dark |
| `on-dark` / `on-dark-muted` / `on-dark-link` | `#C5CEC7` / `#A8B3AC` / `#D5DDD7` | Text, captions and links on `ink` |
| `on-green` | `#E8F5E0` | Text on the green audit panel |
| `line-dark` / `line-dark-strong` / `line-darker` | `#2E3D34` / `#3A4A40` / `#22312A` | Borders and outline buttons on `ink` |
| `marquee` | `#78867D` | Services marquee text (canvas `#6F7D74` lightened to pass 4.5:1) |
| `chip` / `track` / `toggle` | `#F1F3EC` / `#EEF1E9` / `#E9ECE4` | Tag chips, bar tracks, billing toggle |

Note: in Tailwind, `text-muted` resolves to shadcn's `--muted` (`#EEF0EA`); use `text-muted-foreground` for the `#55625A` label colour.

## Type
- Headings: **Space Grotesk** 600–700, letter-spacing −0.02em.
- Body and UI: **Inter** 400/500/600.
- Sizes: page title 30px, section title 18–19px, KPI number 24–30px (Space Grotesk), body 15px, table 14px, labels 12–13px.

## Shape and spacing
- Radius: cards 16–20px, inputs 12px, pills and buttons 999px.
- Page padding 28px 32px (app), 24px (mobile). Gaps 12–20px.
- Shadows only on floating elements (marketing hero card).

## Components
- **KPI card:** label (13px muted) → big number (Space Grotesk) → change line (green / red / muted). Grid `auto-fit minmax(170px,1fr)`.
- **Status pill:** New (green-soft), Contacted / Needs approval (amber), Booked (blue-soft), Won / Closed (ink on lime), Paused (grey).
- **Data table:** white card, header row on `bg`, 12px row padding, horizontal scroll on small screens.
- **AI panel:** dark `ink` card, lime uppercase label ("AI SUMMARY", "AI RECOMMENDATION"), one clear sentence, then the action.
- **Approval card:** media preview with type + time chips, caption, platforms, Approve (green) / Request change (outline).
- **Toggle:** pill switch, lime or green when on.
- **Filter chips:** outline pills; active = ink background, white text.
- **Sidebars:** client portal is dark (`ink`) with lime active item and a business card at top. Admin is white with an "Agency admin" amber tag and an ink active item.

## Screen → route map
| Canvas screen | Route |
|---|---|
| Landing page | `/` |
| My orders, for people without a client (not in the canvas) | `/portal` |
| Client · Sign up & connect | `/portal/connect` |
| Client · Dashboard | `/portal/dashboard` |
| Client · Leads | `/portal/leads` |
| Client · Content & approvals | `/portal/content` |
| Client · Ads | `/portal/ads` |
| Client · Website | `/portal/website` |
| Client · Reports | `/portal/reports` and `/portal/reports/[month]` |
| Client · Billing | `/portal/billing` |
| Admin · All clients | `/admin/clients` |
| Admin · Client detail | `/admin/clients/[clientId]` |
| Admin · Smart inbox | `/admin/inbox` |
| Admin · Content studio | `/admin/studio` |
| Admin · Calendar | `/admin/calendar` |
| Admin · Ads manager | `/admin/ads` |
| Admin · Leads | `/admin/leads` |
| Admin · Reports | `/admin/reports` |
| Admin · Team & settings | `/admin/settings` |
| Admin · Prices (OWNER only, not in the canvas) | `/admin/settings/prices` |
| Admin · Service orders (lawyer's only screen, not in the canvas) | `/admin/orders` and `/admin/orders/[orderId]` |
| Setup · Name & SCUML check | `/start` |
| Setup · Order & pay | `/start/order` |
| Setup · Registration tracker | `/start/track/[token]` (find my order: `/start/track`) |
| Setup · Logo builder | `/start/logo` |
| Setup · Business card creator | `/start/cards` |

## Business setup screens
- Light marketing header with logo, "Business setup" label, a 5-step bar (Name & checks → Order & pay → Track → Logo → Business card) and a WhatsApp link.
- Result verdict pills: "Looks clear" (green-soft), "Risky" (amber), "Taken" (red-soft).
- SCUML card: shown only when a `ScumlCategory` matches; otherwise no card and no "not required" message. Dark `ink` panel, lime label "SCUML CHECK", no pill. Copy: "Your business is likely to need a SCUML certificate (category: <name>). Banks ask for it to open a business account. SCUML is free; we handle the filing." Then the guidance label.
- Name result cards: pill is "Follows naming rules" or "Needs attention" ("Similar names exist" / "Taken" only with a real CAC lookup). Never "Available" or "Looks clear". Each has "Copy name" and "Search CAC yourself" (new tab).
- Price breakdown: dark panel, one line per service (CAC’s fees are inside the price, no separate line), lime total, Paystack button. Trust list with green ticks beside it.
- Payment confirmation (`/start/order/success`): one centred card with the icon and heading in the same place in every state. Confirming = pulsing lime ring; paid = green circle, drawn tick, one small green confetti burst, then the details in turn; failed = still amber icon, no shake. Reduced motion shows the end state at once.
- Tracker: vertical step line (done = green dot with tick, now = lime dot plus a "Now" pill, next = outline). Beside it: "What we need from you" (only while documents are needed) and a dark "Updates" card (public updates only). The canvas's "WhatsApp updates" title is "Updates" until WhatsApp sending exists.
- Logo and card previews use the customer's palette, not Growlinkz colours. The 15 logo fonts are listed in `src/lib/logo/font-list.ts` and are for logos and cards only.
- Logo-only checkout (`/start/order?logo=…`): the logo, contact details with the business name filled in, logo terms, one price line. "Also register this business with CAC" is an optional card beside it. Its tracker has two steps: Paid, Files ready. The step bar ticks "Name & checks" only on orders that had one.
- Logo builder: "Describe your brand" card on the left; on the right the chosen logo (on white, on the customer's colour, shop sign, phone), the editor, a dark bar with a lime "Add to order", then the idea grid. Every preview carries the "Growlinkz preview" watermark until the logo is paid for.
- Card creator: "Your business card" form with the QR choices on the left; on the right the 8 "Suggested designs" as live thumbnails, front and back on a `#E9ECE4` panel, "Scan to test" (the code alone, large, no watermark), then colours, size and font, and the dark bar with a lime button. Small print on cards is Inter; the name uses the card's font.

## Client portal v1
- Pages without data behind them yet (Content & approvals, Ads, Connected accounts) show an amber "Coming soon" pill, what the page will do, and a dark "For now" card. Never sample numbers.
- Empty states say what will appear and why it isn't there yet, not "No data".
- Lead statuses are New, Contacted, Won and Lost. The status pill in the table is a menu that saves as soon as it changes.
- Report pills, in admin only: Draft (amber), Published (green-soft).
- Invoice pills: Due (amber), Overdue (red), Paid (green-soft), Cancelled (grey).
- A wide table sits in a `relative overflow-x-auto` box. Without `relative`, hidden screen-reader text makes the whole page scroll sideways on phones. Give the box a name and `tabIndex={0}` when nothing inside can take focus.

## Copy rules
- Plain, warm, short. Talk about leads, customers and naira, not "engagement metrics".
- Prices in naira with a comma: ₦1,850, ₦300k for big numbers in KPIs.
- Dates: "Mon 14 Dec", "12 min ago". Lagos time.
- Buttons are verbs: "Approve and send", "Generate January plan", "Connect with Facebook".

## Responsive
- Below 900px: sidebar becomes a top bar with a menu button; two-column areas stack.
- Tables scroll sideways inside their card; never squash columns.
- Calendar shows one day at a time on phones.

## Accessibility
- Text contrast ≥ 4.5:1 (grey labels included). Don't use colour alone; pills also have words.
- Visible focus ring (2px green) on every interactive element.
- Charts have a text summary or table for screen readers.
- Respect `prefers-reduced-motion` (turn off marquee, floating and bar animations).
