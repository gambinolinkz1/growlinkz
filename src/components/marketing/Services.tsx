import { Container } from "./Container";
import { Eyebrow } from "./Eyebrow";
import { ServiceTabs } from "./ServiceTabs";

export function Services() {
  return (
    <section
      id="services"
      aria-labelledby="services-title"
      className="border-y border-border bg-white"
    >
      <Container className="py-16 sm:py-24">
        <Eyebrow>What we do</Eyebrow>
        <h2
          id="services-title"
          className="mb-11 max-w-[720px] text-[34px] leading-[1.08] font-bold sm:text-[46px]"
        >
          Everything it takes to get found, get followed and get paid.
        </h2>
        <ServiceTabs />
      </Container>
    </section>
  );
}
