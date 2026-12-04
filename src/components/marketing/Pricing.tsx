import { cn } from "@/lib/utils";

import { BillingCycleProvider, BillingToggle, PlanPrice } from "./BillingCycle";
import { Container } from "./Container";
import { LINKS, PLANS } from "./content";
import { Eyebrow } from "./Eyebrow";

export function Pricing() {
  return (
    <Container className="py-16 sm:py-24">
      <section id="pricing" aria-labelledby="pricing-title">
        <BillingCycleProvider>
          <div className="mb-9 text-center">
            <Eyebrow>Pricing</Eyebrow>
            <h2
              id="pricing-title"
              className="mb-3 text-[34px] leading-[1.08] font-bold sm:text-[46px]"
            >
              Simple monthly plans
            </h2>
            <p className="mb-6 text-lg text-ink-3">
              Ad spend is paid by you, straight to Meta and Google. 3-month
              minimum.
            </p>
            <BillingToggle />
          </div>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(280px,100%),1fr))] items-stretch gap-5">
            {PLANS.map((plan) => (
              <article
                key={plan.name}
                data-surface={plan.popular ? "dark" : undefined}
                className={cn(
                  "flex flex-col gap-[18px] rounded-3xl border p-[30px] transition-[transform,box-shadow] duration-250 ease-out motion-safe:hover:-translate-y-1.5 motion-safe:hover:shadow-[0_24px_50px_-28px_rgba(15,27,20,.45)]",
                  plan.popular
                    ? "border-ink bg-ink text-bg"
                    : "border-border bg-white text-ink",
                )}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-[22px] font-bold">{plan.name}</h3>
                  {plan.popular && (
                    <span className="rounded-full bg-lime px-3 py-1 text-[13px] font-semibold text-ink">
                      Most popular
                    </span>
                  )}
                </div>
                <p className="text-[15px] opacity-85">{plan.audience}</p>
                <PlanPrice monthlyK={plan.monthlyK} />
                <ul className="flex flex-1 flex-col gap-2.5 text-[15px]">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex gap-2.5">
                      <span
                        aria-hidden="true"
                        className={cn(
                          "font-bold",
                          plan.popular ? "text-lime" : "text-green",
                        )}
                      >
                        ✓
                      </span>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                <a
                  href={LINKS.audit}
                  className={cn(
                    "rounded-full p-3.5 text-center font-semibold no-underline",
                    plan.popular
                      ? "bg-lime text-ink hover:bg-[#b8e8a0]"
                      : "bg-ink text-white hover:bg-ink-2",
                  )}
                >
                  Start with {plan.name}
                </a>
              </article>
            ))}
          </div>
        </BillingCycleProvider>
        <p className="mt-7 text-center text-[15px] text-muted-foreground">
          Need a website first? Showcase sites from ₦250,000, e-commerce from
          ₦500,000.
        </p>
      </section>
    </Container>
  );
}
