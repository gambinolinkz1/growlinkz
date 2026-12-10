import { CAC_SEARCH_URL } from "@/lib/cac";

export function CheckOnCac() {
  return (
    <section
      aria-labelledby="check-heading"
      className="rounded-[18px] border border-border bg-white p-5"
    >
      <h2 id="check-heading" className="mb-1.5 text-lg font-bold">
        Check it yourself
      </h2>
      <p className="mb-3 text-sm text-ink-3">
        Once CAC approves, your business appears on CAC’s public search. Look it
        up by name or registration number. You don’t have to take our word for
        it.
      </p>
      <a
        href={CAC_SEARCH_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-11 items-center font-semibold text-green hover:text-green-dark"
      >
        Search CAC’s public register ↗
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    </section>
  );
}
