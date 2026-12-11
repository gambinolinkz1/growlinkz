const REGISTRATION_POINTS = [
  {
    title: "Accredited lawyer.",
    body: "Every filing is done and checked by a CAC-accredited legal practitioner.",
  },
  {
    title: "Backup name filed free.",
    body: "If CAC rejects your first choice, we file your backup at no extra cost.",
  },
  {
    title: "Your own order page.",
    body: "Paid orders get a private link that shows where things are.",
  },
  {
    title: "Check it yourself.",
    body: "Once registered, look your business up on CAC’s public search.",
  },
];

const LOGO_POINTS = [
  {
    title: "The files you need.",
    body: "SVG and PNG for light and dark backgrounds, a website icon and a profile picture.",
  },
  {
    title: "No watermark.",
    body: "It goes once you’ve paid.",
  },
  {
    title: "Your own order page.",
    body: "You get a private link to download your files.",
  },
];

export function TrustList({ logoOnly = false }: { logoOnly?: boolean }) {
  return (
    <ul className="flex flex-col gap-2.5 rounded-[18px] border border-border bg-white p-[18px]">
      {(logoOnly ? LOGO_POINTS : REGISTRATION_POINTS).map((point) => (
        <li key={point.title} className="flex items-start gap-2.5 text-sm">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="mt-0.5 flex-none"
          >
            <circle cx="12" cy="12" r="11" className="fill-green-soft" />
            <path
              d="M7 12.5l3.2 3L17 9"
              className="stroke-green-dark"
              strokeWidth="2.2"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>
            <strong>{point.title}</strong> {point.body}
          </span>
        </li>
      ))}
    </ul>
  );
}
