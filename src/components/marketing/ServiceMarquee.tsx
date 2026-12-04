import { MARQUEE_ITEMS } from "./content";

export function ServiceMarquee() {
  // Two copies so the -50% translate loops seamlessly.
  const items = [...MARQUEE_ITEMS, ...MARQUEE_ITEMS];

  return (
    <div
      aria-hidden="true"
      className="overflow-hidden border-t border-line-darker py-[18px]"
    >
      <div className="flex w-max gap-12 font-heading text-xl font-semibold text-marquee motion-safe:animate-marquee">
        {items.map((item, index) => (
          <span key={index} className="pr-12 whitespace-nowrap">
            {item} <span className="text-lime">✦</span>
          </span>
        ))}
      </div>
    </div>
  );
}
