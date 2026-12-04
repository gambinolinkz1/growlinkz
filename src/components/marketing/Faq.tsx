import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

import { FAQS } from "./content";

export function Faq() {
  return (
    <section
      id="faq"
      aria-labelledby="faq-title"
      className="mx-auto max-w-[908px] px-6 pt-10 pb-16 sm:pb-24"
    >
      <h2
        id="faq-title"
        className="mb-8 text-center text-[32px] leading-[1.1] font-bold sm:text-[42px]"
      >
        Questions, answered
      </h2>
      <Accordion type="single" collapsible className="gap-3">
        {FAQS.map((faq) => (
          <AccordionItem
            key={faq.question}
            value={faq.question}
            className="rounded-[14px] border border-border bg-white px-[22px] py-[18px] not-last:border-b"
          >
            <AccordionTrigger className="cursor-pointer font-sans tracking-normal items-center gap-4 rounded-md py-0 text-[17px] font-semibold hover:no-underline focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-green">
              {faq.question}
            </AccordionTrigger>
            <AccordionContent className="pt-3 pb-0 text-base text-ink-3">
              {faq.answer}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
