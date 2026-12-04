import type { ScumlResult } from "@/server/services/scuml-logic";

export function ScumlCard({
  result,
  description,
}: {
  result: ScumlResult;
  description: string;
}) {
  const pill =
    result.status === "required"
      ? { label: "SCUML required", className: "bg-amber text-ink" }
      : result.status === "may-be-required"
        ? { label: "May be required", className: "bg-amber-soft text-amber-text" }
        : { label: "Not usually needed", className: "bg-green-soft text-green-dark" };

  return (
    <article
      data-surface="dark"
      className="flex flex-col gap-2.5 rounded-[18px] bg-ink p-[22px] text-on-dark"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-lime">SCUML CHECK</span>
        <span className={`rounded-full px-3 py-1 text-[13px] font-bold ${pill.className}`}>
          {pill.label}
        </span>
      </div>
      {result.status === "not-required" ? (
        <>
          <h2 className="text-[22px] font-bold text-white">
            Your business doesn’t look like it needs SCUML.
          </h2>
          <p className="text-sm">
            Nothing in “{description}” matches a category on our SCUML list.
          </p>
        </>
      ) : (
        <>
          <h2 className="text-[22px] font-bold text-white">
            {result.status === "required"
              ? `${result.category.name} must register with SCUML.`
              : `${result.category.name} may need to register with SCUML.`}
          </h2>
          <p className="text-sm">{result.category.reason}</p>
          <p className="text-[13px]">
            Matched category:{" "}
            <strong className="text-white">{result.category.name}</strong> · Based on: “
            {result.matchedPhrase}”
          </p>
          {result.category.pendingApproval && (
            <p className="text-xs text-on-dark-muted">
              Our SCUML category list is still pending review by our lawyer.
            </p>
          )}
        </>
      )}
      <p className="text-xs text-on-dark-muted">
        Guidance only. Our lawyer confirms before anything is filed.
      </p>
    </article>
  );
}
