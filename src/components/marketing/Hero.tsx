import { HERO_STATS, LEAD_SOURCES, LINKS } from "./content";
import { HeroWord } from "./HeroWord";
import { LeadPing } from "./LeadPing";

export function Hero() {
  return (
    <section
      id="top"
      className="mx-auto flex max-w-[1248px] flex-wrap items-center gap-14 px-6 pt-14 pb-[88px]"
    >
      <div className="min-w-0 flex-[1_1_500px]">
        <p className="mb-[22px] inline-flex items-center gap-2.5 rounded-full border border-line-dark px-3.5 py-[7px] text-sm text-on-dark">
          <span className="size-2 rounded-full bg-lime motion-safe:animate-ping-ring" />
          Booking new Lagos clients for January
        </p>
        <h1 className="mb-[22px] text-[42px] font-bold leading-[1.03] text-white sm:text-[54px] lg:text-[64px]">
          We don’t just build pages.
          <br />
          We bring you <HeroWord />.
        </h1>
        <p className="mb-[34px] max-w-[540px] text-[17px] text-on-dark sm:text-[19px]">
          Growlinkz builds your website, grows your social pages, runs your ads
          and shows you exactly where every customer came from.
        </p>
        <div className="mb-10 flex flex-wrap gap-3">
          <a
            href={LINKS.audit}
            className="rounded-full bg-lime px-7 py-[17px] text-[17px] font-semibold text-ink no-underline hover:bg-[#b8e8a0]"
          >
            Book a free growth audit
          </a>
          <a
            href={LINKS.work}
            className="rounded-full border border-line-dark-strong px-7 py-[17px] text-[17px] font-semibold text-white no-underline hover:border-on-dark-muted"
          >
            See our work →
          </a>
        </div>
        <dl className="flex flex-wrap gap-9">
          {HERO_STATS.map((stat) => (
            <div key={stat.label} className="flex flex-col-reverse">
              <dt className="text-sm text-on-dark-muted">{stat.label}</dt>
              <dd className="font-heading text-[34px] font-bold text-white">
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="relative min-w-0 flex-[1_1_440px] py-5">
        <figure className="rounded-[22px] bg-white p-[26px] text-ink shadow-[0_40px_80px_-40px_rgba(0,0,0,.6)] motion-safe:animate-float">
          <figcaption className="mb-3.5 flex items-center justify-between">
            <span className="font-semibold">Leads this month</span>
            <span className="rounded-full bg-chip px-2.5 py-1 text-xs text-muted-foreground">
              Sample data
            </span>
          </figcaption>
          <div className="mb-5 flex items-baseline gap-3">
            <span className="font-heading text-[52px] font-bold">128</span>
            <span className="font-semibold text-green">
              <span aria-hidden="true">▲ </span>
              <span className="sr-only">up </span>34%
            </span>
          </div>
          <ul className="flex flex-col gap-3">
            {LEAD_SOURCES.map((source) => (
              <li key={source.name}>
                <div className="mb-1.5 flex justify-between text-sm">
                  <span>{source.name}</span>
                  <span className="font-semibold">{source.count}</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-track">
                  <div
                    className={`h-2.5 origin-left rounded-full motion-safe:animate-grow ${source.bar}`}
                  />
                </div>
              </li>
            ))}
          </ul>
        </figure>
        <div className="absolute -bottom-[26px] left-0 flex max-w-[300px] items-center gap-3 rounded-2xl border border-line-dark bg-ink-soft px-[18px] py-3.5 text-white shadow-[0_20px_40px_-20px_rgba(0,0,0,.6)] motion-safe:animate-float-late lg:-left-7">
          <span
            aria-hidden="true"
            className="flex size-[38px] flex-none items-center justify-center rounded-[10px] bg-lime font-bold text-ink"
          >
            +1
          </span>
          <LeadPing />
        </div>
      </div>
    </section>
  );
}
