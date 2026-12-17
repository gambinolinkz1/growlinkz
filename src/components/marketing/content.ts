// Copy for the landing page, taken from the design canvas. Text in [brackets]
// is a placeholder the owner still has to supply.

export const LINKS = {
  startBusiness: "/start",
  signIn: "/sign-in",
  audit: "#audit",
  work: "#work",
  privacy: "/privacy",
  terms: "/terms",
  // Footer placeholders until the real profiles exist.
  // TODO(owner): real Instagram profile URL.
  instagram: "#top",
  // TODO(owner): real WhatsApp link (https://wa.me/234…).
  whatsapp: "#top",
} as const;

export const NAV_LINKS = [
  { label: "Our work", href: "#work" },
  { label: "Start a business", href: LINKS.startBusiness },
  { label: "Services", href: "#services" },
  { label: "Client portal", href: "#dashboard" },
  { label: "Pricing", href: "#pricing" },
  { label: "FAQ", href: "#faq" },
] as const;

export const HERO_WORDS = ["customers", "leads", "sales", "followers"];

export const HERO_STATS = [
  // TODO(owner): replace [NUMBER] with the real count of websites launched.
  { value: "[NUMBER]+", label: "Websites launched" },
  { value: "48 hrs", label: "Free audit turnaround" },
  { value: "0", label: "Fake followers, ever" },
] as const;

export const LEAD_PINGS = [
  {
    title: "New lead · Instagram reel",
    detail: "3-bed duplex enquiry · just now",
  },
  {
    title: "New lead · Google search",
    detail: "Land in Ibeju-Lekki · 2 min ago",
  },
  { title: "New lead · Meta ad", detail: "WhatsApp chat started · 5 min ago" },
];

export const LEAD_SOURCES = [
  { name: "Instagram (organic)", count: 46, bar: "w-full bg-green" },
  {
    name: "Meta ads",
    count: 38,
    bar: "w-[83%] bg-[#5FB24A] [animation-delay:.15s]",
  },
  {
    name: "Google search",
    count: 27,
    bar: "w-[59%] bg-[#9CCB7E] [animation-delay:.3s]",
  },
  {
    name: "Website direct",
    count: 17,
    bar: "w-[37%] bg-[#C9DFB8] [animation-delay:.45s]",
  },
] as const;

export const MARQUEE_ITEMS = [
  "Websites",
  "SEO",
  "Instagram growth",
  "TikTok",
  "Meta ads",
  "Google ads",
  "Lead tracking",
  "Reporting",
];

export type WorkFilterId = "all" | "web" | "app";

export const WORK_FILTERS: { id: WorkFilterId; label: string }[] = [
  { id: "all", label: "All projects" },
  { id: "web", label: "Websites" },
  { id: "app", label: "Apps & backends" },
];

export type Project = {
  id: string;
  name: string;
  kind: string;
  domain: string;
  href: string;
  initials: string;
  /** Replace the placeholder file in public/work/ with a real screenshot. */
  screenshot: string;
  categories: Exclude<WorkFilterId, "all">[];
  /** Tailwind classes for the coloured frame around the screenshot. */
  tint: string;
  body: string;
  tags: string[];
};

export const PROJECTS: Project[] = [
  {
    id: "verity",
    name: "Verity Homes & Properties",
    kind: "Real estate",
    domain: "verityhomes.ng",
    href: "https://www.verityhomes.ng",
    initials: "VH",
    screenshot: "/work/verity-homes.webp",
    categories: ["web", "app"],
    tint: "bg-[#E3EEF9]",
    body: "Property sales, rentals and investment site with SEO landing pages, lead tracking on every enquiry and an admin backend for listings and leads.",
    tags: ["Website", "Admin backend", "SEO", "Lead tracking"],
  },
  {
    id: "greater",
    name: "Greater Place",
    kind: "Nonprofit · performing arts & youth development",
    domain: "greaterplace.org",
    href: "https://greaterplace.org",
    initials: "GP",
    screenshot: "/work/greater-place.webp",
    categories: ["web", "app"],
    tint: "bg-[#F6EAF7]",
    body: "Website for a faith-based nonprofit that uses dance, mentorship and creative expression to help young people grow into leaders, with programs, events, a training pathway and an admin backend.",
    tags: ["Website", "Admin backend", "Nonprofit"],
  },
  {
    id: "donquixote",
    name: "Donquixote FX",
    kind: "Trading web app",
    domain: "donquixote.app",
    href: "https://donquixote.app",
    initials: "DQ",
    screenshot: "/work/donquixote.webp",
    categories: ["app"],
    tint: "bg-[#E6F4EA]",
    body: "Forex setup-alert app that watches the market and sends traders real-time trade alerts.",
    tags: ["Web app", "Real-time alerts"],
  },
  {
    id: "stereolinkz",
    name: "Stereolinkz",
    kind: "Payments & FX",
    domain: "stereolinkz.com",
    href: "https://stereolinkz.com",
    initials: "SL",
    screenshot: "/work/stereolinkz.webp",
    categories: ["app"],
    tint: "bg-[#EFE8FB]",
    body: "Website for international payments, school fees, proof of funds and FX, with a team admin dashboard behind it.",
    tags: ["Website", "Admin dashboard", "Google Business Profile"],
  },
  {
    id: "orthoroyal",
    name: "OrthoRoyal",
    kind: "Healthcare · prosthetics & orthotics",
    domain: "orthoroyal.com.ng",
    href: "https://www.orthoroyal.com.ng",
    initials: "OR",
    screenshot: "/work/orthoroyal.webp",
    categories: ["web"],
    tint: "bg-[#FFF3D6]",
    body: "Website for a Lagos prosthetics and orthotics clinic, with service pages, patient stories, trusted partners and a FAQ.",
    tags: ["Website", "SEO", "Healthcare"],
  },
  {
    id: "bopstore",
    name: "BopStore",
    kind: "E-commerce · marketplace",
    domain: "bopstore.com.ng",
    href: "https://www.bopstore.com.ng",
    initials: "BS",
    screenshot: "/work/bopstore.webp",
    categories: ["app"],
    tint: "bg-[#FDE9E4]",
    body: "Online marketplace with top vendors, product categories, service bookings from ₦1,000 and WhatsApp support.",
    tags: ["E-commerce", "Vendors", "Admin backend"],
  },
];

export const SERVICES = [
  {
    title: "Websites",
    body: "Fast, SEO-ready websites built to turn visitors into WhatsApp chats and orders, with hosting and updates included.",
    points: [
      "Next.js sites that load fast",
      "SEO landing pages",
      "WhatsApp and Paystack built in",
      "Hosting and monthly updates",
    ],
    result: "More enquiries from Google",
  },
  {
    title: "Social growth",
    body: "Content plans, reels, carousels and captions posted on schedule, plus daily replies to comments and DMs.",
    points: [
      "Monthly content calendar",
      "Reels and carousels",
      "Daily community replies",
      "Collabs and UGC",
    ],
    result: "Real followers who buy",
  },
  {
    title: "Ads",
    body: "Meta and Google ads aimed at real buyers, with retargeting so people who showed interest come back.",
    points: [
      "Meta and Instagram ads",
      "Google Search ads",
      "Retargeting and lookalikes",
      "Weekly budget tuning",
    ],
    result: "Lower cost per lead",
  },
  {
    title: "Automation and leads",
    body: "Comment-to-DM replies, instant answers and a lead pipeline, so no enquiry is ever missed.",
    points: [
      "Comment-to-DM triggers",
      "Instant auto-replies",
      "WhatsApp handoff",
      "Every lead logged",
    ],
    result: "No missed customers",
  },
  {
    title: "Reporting",
    body: "A live dashboard and a monthly report showing leads, cost per lead and what to do next.",
    points: [
      "Live client portal",
      "Leads by source",
      "Ad spend and return",
      "Monthly next-step plan",
    ],
    result: "Proof of what your money did",
  },
];

export const STEPS = [
  {
    when: "Week 1",
    title: "Audit and onboard",
    body: "We review your pages and site, agree goals and get partner access to your accounts.",
  },
  {
    when: "Weeks 1–2",
    title: "Set up tracking",
    body: "Profile makeover, pixel and tags installed, DM automation and your lead dashboard switched on.",
  },
  {
    when: "Months 1–2",
    title: "Post and test",
    body: "Daily content goes live and small ad tests find the audiences and posts that bring customers.",
  },
  {
    when: "Month 3",
    title: "Scale what works",
    body: "Budget moves to the winners, collabs start and we plan the next quarter with you.",
  },
];

export type LeadStatus = "New" | "Contacted" | "Inspection booked";

export const SAMPLE_LEADS: {
  name: string;
  interest: string;
  source: string;
  status: LeadStatus;
}[] = [
  {
    name: "Adaeze O.",
    interest: "3-bed duplex, Lekki",
    source: "Meta ad",
    status: "New",
  },
  {
    name: "Tunde B.",
    interest: "Land, Ibeju-Lekki",
    source: "Google search",
    status: "Contacted",
  },
  {
    name: "Kemi A.",
    interest: "Rent, Yaba",
    source: "Instagram reel",
    status: "Inspection booked",
  },
  {
    name: "Chidi N.",
    interest: "Investment plan",
    source: "Website",
    status: "New",
  },
  {
    name: "Funmi S.",
    interest: "Property management",
    source: "WhatsApp link",
    status: "Contacted",
  },
];

export type Plan = {
  name: string;
  audience: string;
  /** Monthly price in thousands of naira. */
  monthlyK: number;
  popular: boolean;
  features: string[];
};

export const PLANS: Plan[] = [
  {
    name: "Starter",
    audience: "Small shops getting consistent online",
    monthlyK: 150,
    popular: false,
    features: [
      "2 platforms",
      "12 posts a month, incl. 4 reels",
      "Replies within 24 hours",
      "Boosting 2 winning posts",
      "Website hosting and small edits",
      "Monthly summary",
    ],
  },
  {
    name: "Growth",
    audience: "Businesses ready to sell online",
    monthlyK: 300,
    popular: true,
    features: [
      "3 platforms",
      "20 posts a month, incl. 10 reels",
      "Daily replies + comment-to-DM automation",
      "Meta ads + retargeting",
      "Monthly SEO and Google Business Profile",
      "Lead dashboard + monthly call",
    ],
  },
  {
    name: "Scale",
    audience: "Established brands pushing hard",
    monthlyK: 550,
    popular: false,
    features: [
      "Up to 4 platforms",
      "30 posts a month, incl. 16 reels + a shoot",
      "Influencer outreach",
      "Meta + Google ads + lookalikes",
      "Campaign landing pages",
      "Fortnightly strategy calls",
    ],
  },
];

export const FAQS = [
  {
    question: "Do you buy followers or use engagement bots?",
    answer:
      "Never. Fake engagement gets accounts restricted and doesn’t buy anything. We grow real audiences that turn into customers.",
  },
  {
    question: "Who pays for the ads?",
    answer:
      "You do, directly to Meta and Google from your own account. We manage it and report every naira.",
  },
  {
    question: "Why a 3-month minimum?",
    answer:
      "Organic growth and ad testing need about 90 days to show reliable results. After that, it’s month to month.",
  },
  {
    question: "Do I keep my pages and website?",
    answer:
      "Yes. Your pages, ad accounts, domain and website always belong to you. We only get partner access.",
  },
  {
    question: "How soon will I see leads?",
    answer:
      "Tracking is live in the first two weeks, so you’ll see every enquiry from then on. Ads usually bring leads within the first month.",
  },
];
