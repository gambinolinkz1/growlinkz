import { ORDER_TERMS, type Terms } from "@/config/order-terms";
import { FieldError } from "@/components/start/form-fields";

export function TermsBox({
  terms = ORDER_TERMS,
  accepted,
  errors,
  onChange,
}: {
  terms?: Terms;
  accepted: boolean;
  errors?: string[];
  onChange: (accepted: boolean) => void;
}) {
  return (
    <section className="flex flex-col gap-2.5 rounded-[18px] border border-border bg-white p-5">
      <h2 className="text-[19px] font-bold">Terms and refunds</h2>
      <p className="text-sm text-ink-3">{terms.refundPolicy}</p>
      <ul className="list-disc pl-5 text-sm text-ink-3">
        {terms.points.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
        <input
          type="checkbox"
          checked={accepted}
          onChange={(e) => onChange(e.target.checked)}
          aria-invalid={errors ? true : undefined}
          aria-describedby={errors ? "order-terms-error" : undefined}
          className="size-[22px] flex-none accent-green"
        />
        I accept these terms and the refund policy
      </label>
      <FieldError id="order-terms-error" errors={errors} />
    </section>
  );
}
