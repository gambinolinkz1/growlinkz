import type { ScumlCardData } from "@/server/services/scuml-logic";

import { GuidanceLabel } from "./GuidanceLabel";

/** Only rendered when a ScumlCategory matched; no match means no card. */
export function ScumlCard({ result }: { result: ScumlCardData }) {
  return (
    <article
      data-surface="dark"
      className="flex flex-col gap-2.5 rounded-[18px] bg-ink p-[22px] text-on-dark"
    >
      <span className="text-xs font-bold text-lime">SCUML CHECK</span>
      <h2 className="text-[22px] leading-snug font-bold text-white">
        Your business is likely to need a SCUML certificate (category:{" "}
        {result.categoryName}).
      </h2>
      <p className="text-sm">
        Banks ask for it to open a business account. SCUML is free; we handle
        the filing.
      </p>
      {result.pendingApproval && (
        <p className="text-xs text-on-dark-muted">
          Our SCUML category list is still pending review by our lawyer.
        </p>
      )}
      <GuidanceLabel onDark />
    </article>
  );
}
