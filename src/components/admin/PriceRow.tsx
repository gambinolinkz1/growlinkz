"use client";

import { useActionState } from "react";

import { saveServicePrice } from "@/app/_actions/update-service-price";

const input =
  "w-full rounded-xl border border-border-strong bg-white px-3 py-2.5 text-sm text-ink";
const label = "flex flex-col gap-1 text-xs text-muted-foreground";

export function PriceRow({
  price,
}: {
  price: {
    key: string;
    label: string;
    /** Plain naira for the input, e.g. "35000". */
    naira: string;
    active: boolean;
    sortOrder: number;
    changedBy: string | null;
  };
}) {
  const [state, action, saving] = useActionState(saveServicePrice, null);
  return (
    <form
      action={action}
      aria-label={price.label}
      className="flex flex-wrap items-end gap-3 border-t border-track px-5 py-4"
    >
      <input type="hidden" name="key" value={price.key} />
      <label className={`${label} flex-[3_1_220px]`}>
        Label
        <input
          name="label"
          defaultValue={price.label}
          maxLength={80}
          className={input}
        />
      </label>
      <label className={`${label} flex-[1_1_110px]`}>
        Price (₦)
        <input
          name="price"
          inputMode="decimal"
          defaultValue={price.naira}
          className={input}
        />
      </label>
      <label className={`${label} flex-[0_1_80px]`}>
        Order
        <input
          name="sortOrder"
          inputMode="numeric"
          defaultValue={price.sortOrder}
          className={input}
        />
      </label>
      <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
        <input
          type="checkbox"
          name="active"
          defaultChecked={price.active}
          className="size-5 accent-green"
        />
        Active
      </label>
      <button
        type="submit"
        disabled={saving}
        className="min-h-11 cursor-pointer rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white hover:bg-ink-2 disabled:opacity-70"
      >
        {saving ? "Saving…" : "Save"}
      </button>
      <p className="basis-full text-xs text-muted-foreground">
        {price.changedBy ??
          "Placeholder price. Save it, changed or not, before taking live payments."}
        {state && (
          <span
            role="status"
            className={`ml-2 font-semibold ${state.ok ? "text-green" : "text-red-text"}`}
          >
            {state.message}
          </span>
        )}
      </p>
    </form>
  );
}
