import { PortalPage } from "./PortalPage";
import { Pill } from "./Pill";

/** A page we haven't built. Says what it will do; never shows numbers. */
export function ComingSoon({
  title,
  intro,
  heading,
  points,
  meanwhile,
}: {
  title: string;
  intro: string;
  heading: string;
  points: { title: string; body: string }[];
  meanwhile: string;
}) {
  return (
    <PortalPage title={title} intro={intro}>
      <section className="rounded-[18px] border border-border bg-white p-6">
        <Pill tone="amber">Coming soon</Pill>
        <h2 className="mt-3 text-[22px] font-bold">{heading}</h2>
        <ul className="mt-4 grid gap-3.5 sm:grid-cols-3">
          {points.map((point) => (
            <li
              key={point.title}
              className="rounded-[14px] border border-dashed border-border-strong bg-bg p-4"
            >
              <h3 className="font-bold">{point.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{point.body}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className="rounded-[18px] bg-ink p-[22px] text-on-dark">
        <h2 className="mb-1.5 text-lg font-bold text-white">For now</h2>
        <p>{meanwhile}</p>
      </section>
    </PortalPage>
  );
}
