import { formatNaira } from "@/lib/money";
import {
  isIncluded,
  isRegistration,
  type ServiceKey,
  type ServiceOffer,
} from "@/lib/service-catalog";
import { cn } from "@/lib/utils";

export function ServicePicker({
  offers,
  selected,
  onToggle,
}: {
  offers: ServiceOffer[];
  selected: ServiceKey[];
  onToggle: (key: ServiceKey) => void;
}) {
  return (
    <fieldset className="rounded-[18px] border border-border bg-white p-5">
      <legend className="float-left mb-3 w-full font-heading text-[19px] font-bold tracking-[-0.02em]">
        Choose what you need
      </legend>
      <div className="clear-both flex flex-col gap-2">
        {offers.map((offer) => {
          const included = isIncluded(selected, offer.key);
          const registration = isRegistration(offer.key);
          const checked =
            selected.includes(offer.key) || (included && !registration);
          return (
            <label
              key={offer.key}
              className={cn(
                "flex cursor-pointer items-start gap-3.5 rounded-[14px] border p-3.5 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-green",
                checked ? "border-lime bg-[#F1F7EC]" : "border-border bg-white",
              )}
            >
              <input
                type={registration ? "radio" : "checkbox"}
                name={registration ? "registration" : offer.key}
                checked={checked}
                disabled={included && !registration}
                onChange={() => onToggle(offer.key)}
                className="mt-0.5 size-[22px] flex-none accent-green"
              />
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{offer.label}</span>
                <span className="block text-[13px] text-muted-foreground">
                  {offer.description}
                </span>
              </span>
              <span className="font-bold whitespace-nowrap">
                {included && !registration
                  ? "In bundle"
                  : formatNaira(offer.priceKobo)}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
