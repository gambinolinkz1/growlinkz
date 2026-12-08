import { cn } from "@/lib/utils";
import type { ScumlCardData } from "@/server/services/scuml-logic";

import { GuidanceLabel } from "./GuidanceLabel";

/** Only rendered when a ScumlCategory matched; no match means no card. */
export function ScumlCard({ result }: { result: ScumlCardData }) {
  return (
    <article
      data-surface="dark"
      className="flex flex-col gap-2.5 rounded-[18px] bg-ink p-[22px] text-on-dark"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-lime">SCUML CHECK</span>
        <span
          className={cn(
            "rounded-full px-3 py-1 text-[13px] font-bold",
            result.required
              ? "bg-amber text-ink"
              : "bg-amber-soft text-amber-text",
          )}
        >
          {result.required ? "SCUML required" : "May be required"}
        </span>
      </div>
      <h2 className="text-[22px] font-bold text-white">
        {result.categoryName} {result.required ? "must" : "may need to"}{" "}
        register with SCUML.
      </h2>
      <p className="text-sm">{result.reason}</p>
      <p className="text-[13px]">
        Matched category:{" "}
        <strong className="text-white">{result.categoryName}</strong>
        {result.basedOn && <> · Based on: “{result.basedOn}”</>}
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
