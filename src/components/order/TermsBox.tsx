import { acceptedVersions, type Terms } from "@/config/order-terms";
import { LegalLinks } from "@/components/legal/LegalLinks";
import { FieldError } from "@/components/start/form-fields";

/** Every set of terms for what is being bought, accepted together. */
export function TermsBox({
  terms,
  accepted,
  errors,
  onChange,
}: {
  terms: readonly Terms[];
  /** Versions ticked so far. New terms on the page untick the box. */
  accepted: readonly string[];
  errors?: string[];
  onChange: (accepted: string[]) => void;
}) {
  const several = terms.length > 1;
  return (
    <section className="flex flex-col gap-2.5 rounded-[18px] border border-border bg-white p-5">
      <h2 className="text-[19px] font-bold">Terms and refunds</h2>
      {terms.map(({ version, title, refundPolicy, points }) => (
        <div key={version} className="flex flex-col gap-2.5">
          {several && <h3 className="mt-1 font-bold">{title}</h3>}
          <p className="text-sm text-ink-3">{refundPolicy}</p>
          {points.length > 0 && (
            <ul className="list-disc pl-5 text-sm text-ink-3">
              {points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          )}
        </div>
      ))}
      <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
        <input
          type="checkbox"
          checked={acceptedVersions(terms, accepted).length > 0}
          onChange={(e) =>
            onChange(
              e.target.checked ? terms.map(({ version }) => version) : [],
            )
          }
          aria-invalid={errors ? true : undefined}
          aria-describedby={errors ? "order-terms-error" : undefined}
          className="size-[22px] flex-none accent-green"
        />
        {several
          ? "I accept all of these terms and refund policies"
          : "I accept these terms and the refund policy"}
      </label>
      <LegalLinks newTab />
      <FieldError id="order-terms-error" errors={errors} />
    </section>
  );
}
