import { Container } from "./Container";
import { STEPS } from "./content";
import { Eyebrow } from "./Eyebrow";

export function HowItWorks() {
  return (
    <Container className="py-16 sm:py-24">
      <section id="how" aria-labelledby="how-title">
        <Eyebrow>How it works</Eyebrow>
        <h2
          id="how-title"
          className="mb-11 text-[34px] leading-[1.08] font-bold sm:text-[46px]"
        >
          Your first 90 days
        </h2>
        <ol className="grid grid-cols-[repeat(auto-fit,minmax(230px,1fr))] gap-5">
          {STEPS.map((step, index) => (
            <li
              key={step.title}
              className="rounded-[20px] border border-border bg-white p-[26px] transition-[transform,box-shadow] duration-250 ease-out motion-safe:hover:-translate-y-1.5 motion-safe:hover:shadow-[0_24px_50px_-28px_rgba(15,27,20,.45)]"
            >
              <div className="mb-[18px] flex items-center justify-between">
                <span
                  aria-hidden="true"
                  className="flex size-10 items-center justify-center rounded-xl bg-lime font-heading font-bold"
                >
                  {index + 1}
                </span>
                <span className="text-[13px] font-semibold text-muted-foreground">
                  {step.when}
                </span>
              </div>
              <h3 className="mb-2 text-[21px] font-bold">{step.title}</h3>
              <p className="text-[15px] text-ink-3">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>
    </Container>
  );
}
