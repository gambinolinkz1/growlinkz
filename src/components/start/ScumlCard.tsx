import type { ScumlResult } from "@/server/services/scuml-logic";

import { GuidanceLabel } from "./GuidanceLabel";

const PILL: Record<
  ScumlResult["status"],
  { label: string; className: string }
> = {
  required: { label: "SCUML required", className: "bg-amber text-ink" },
  maybe: {
    label: "May be required",
    className: "bg-amber-soft text-amber-text",
  },
  not_required: {
    label: "Not usually needed",
    className: "bg-green-soft text-green-dark",
  },
};

function headline(result: ScumlResult) {
  if (result.status === "not_required") {
    return "Your business doesn’t look like it needs SCUML.";
  }
  if (!result.category) return "Your business may need SCUML.";
  return result.status === "required"
    ? `${result.category.name} must register with SCUML.`
    : `${result.category.name} may need to register with SCUML.`;
}

export function ScumlCard({ result }: { result: ScumlResult }) {
  const pill = PILL[result.status];
  return (
    <article
      data-surface="dark"
      className="flex flex-col gap-2.5 rounded-[18px] bg-ink p-[22px] text-on-dark"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-lime">SCUML CHECK</span>
        <span
          className={`rounded-full px-3 py-1 text-[13px] font-bold ${pill.className}`}
        >
          {pill.label}
        </span>
      </div>
      <h2 className="text-[22px] font-bold text-white">{headline(result)}</h2>
      <p className="text-sm">{result.reason}</p>
      {result.followUpQuestion && (
        <p className="rounded-xl border border-line-dark-strong px-3.5 py-2.5 text-sm">
          <strong className="text-white">Our lawyer will ask:</strong>{" "}
          {result.followUpQuestion}
        </p>
      )}
      {(result.category || result.basedOn) && (
        <p className="text-[13px]">
          {result.category && (
            <>
              Matched category:{" "}
              <strong className="text-white">{result.category.name}</strong>
            </>
          )}
          {result.category && result.basedOn && " · "}
          {result.basedOn && <>Based on: “{result.basedOn}”</>}
        </p>
      )}
      {result.category?.pendingApproval && (
        <p className="text-xs text-on-dark-muted">
          Our SCUML category list is still pending review by our lawyer.
        </p>
      )}
      <GuidanceLabel onDark />
    </article>
  );
}
