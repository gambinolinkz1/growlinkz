import { ORDER_STATUS_LABELS, ORDER_STATUSES } from "@/lib/order-status";
import { SERVICE_KEYS } from "@/lib/service-catalog";

import { control, field, outlineButton } from "./form-styles";

const SERVICE_LABELS: Record<(typeof SERVICE_KEYS)[number], string> = {
  STARTER: "Starter bundle",
  CAC_BUSINESS_NAME: "CAC business name",
  CAC_LTD: "CAC company (Ltd)",
  SCUML: "SCUML",
  LOGO: "Logo",
  BUSINESS_CARD: "Business cards",
};

/** A plain GET form, so filters live in the URL and work without JS. */
export function OrderFilters({
  status,
  service,
  q,
}: {
  status?: string;
  service?: string;
  q?: string;
}) {
  return (
    <form
      role="search"
      aria-label="Filter orders"
      className="flex flex-wrap items-end gap-3 rounded-[18px] border border-border bg-white p-4"
    >
      <label className={`${field} flex-[2_1_220px]`}>
        Search
        <input
          name="q"
          type="search"
          defaultValue={q}
          placeholder="Order number, name or email"
          className={control}
        />
      </label>
      <label className={`${field} flex-[1_1_170px]`}>
        Status
        <select name="status" defaultValue={status ?? ""} className={control}>
          <option value="">All statuses</option>
          {ORDER_STATUSES.map((value) => (
            <option key={value} value={value}>
              {ORDER_STATUS_LABELS[value]}
            </option>
          ))}
        </select>
      </label>
      <label className={`${field} flex-[1_1_170px]`}>
        Service
        <select name="service" defaultValue={service ?? ""} className={control}>
          <option value="">All services</option>
          {SERVICE_KEYS.map((value) => (
            <option key={value} value={value}>
              {SERVICE_LABELS[value]}
            </option>
          ))}
        </select>
      </label>
      <button type="submit" className={outlineButton}>
        Filter
      </button>
    </form>
  );
}
