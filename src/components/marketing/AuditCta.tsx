import type { ReactNode } from "react";

export function AuditCta({ form }: { form: ReactNode }) {
  return (
    <section
      id="audit"
      aria-labelledby="audit-title"
      className="mx-auto mb-16 max-w-[1248px] px-6 sm:mb-24"
    >
      <div className="flex flex-wrap items-center justify-between gap-8 rounded-[30px] bg-green px-6 py-10 text-white sm:px-11 sm:py-14">
        <div className="min-w-0 flex-[1_1_420px]">
          <h2
            id="audit-title"
            className="mb-3 text-[32px] leading-[1.1] font-bold sm:text-[42px]"
          >
            Get a free growth audit
          </h2>
          <p className="text-lg text-on-green">
            We review your website and social pages and send you a mock-up plus
            a 90-day plan within 48 hours. Free, no obligation.
          </p>
        </div>
        <div className="min-w-0 flex-[1_1_360px]">{form}</div>
      </div>
    </section>
  );
}
