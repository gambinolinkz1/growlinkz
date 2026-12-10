"use client";

import { useActionState } from "react";

import { saveScumlOverride } from "@/app/_actions/order-admin";
import type { ScumlDecision } from "@/generated/prisma/client";

import { ActionMessage } from "./ActionMessage";
import { control, field, outlineButton } from "./form-styles";

const DECISIONS: [ScumlDecision, string][] = [
  ["REQUIRED", "Required"],
  ["MAY_BE_REQUIRED", "May be required"],
  ["NOT_REQUIRED", "Not required"],
];

export function ScumlOverrideForm({
  orderId,
  categories,
  current,
}: {
  orderId: string;
  categories: { id: string; name: string }[];
  current: { decision: ScumlDecision | null; categoryId: string | null };
}) {
  const [state, action, saving] = useActionState(saveScumlOverride, null);
  return (
    <form
      action={action}
      className="flex flex-col gap-3 border-t border-track pt-3"
    >
      <input type="hidden" name="orderId" value={orderId} />
      <div className="flex flex-wrap gap-2">
        <label className={`${field} flex-[1_1_160px]`}>
          Your decision
          <select
            name="decision"
            defaultValue={current.decision ?? ""}
            className={control}
          >
            <option value="" disabled>
              Choose…
            </option>
            {DECISIONS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className={`${field} flex-[2_1_200px]`}>
          Category
          <select
            name="categoryId"
            defaultValue={current.categoryId ?? ""}
            className={control}
          >
            <option value="">None</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className={field}>
        Note (internal)
        <textarea name="note" rows={2} maxLength={500} className={control} />
      </label>
      <button
        type="submit"
        disabled={saving}
        className={`${outlineButton} self-start`}
      >
        {saving ? "Saving…" : "Save SCUML decision"}
      </button>
      <ActionMessage state={state} />
    </form>
  );
}
