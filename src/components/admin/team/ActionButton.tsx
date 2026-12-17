"use client";

import { useActionState } from "react";

import { FormMessage } from "@/components/shell/FormMessage";
import { cn } from "@/lib/utils";
import type { FormState } from "@/server/run-form-action";

/** One button that runs one action for one person or invite, and says whose. */
export function ActionButton({
  action,
  ids,
  label,
  who,
  danger = false,
}: {
  action: (previous: FormState, form: FormData) => Promise<FormState>;
  ids: Record<string, string>;
  label: string;
  who: string;
  danger?: boolean;
}) {
  const [state, submit, busy] = useActionState(action, null);
  return (
    <form action={submit} className="flex flex-col items-start">
      {Object.entries(ids).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <button
        type="submit"
        disabled={busy}
        className={cn(
          "min-h-11 cursor-pointer text-sm font-semibold disabled:opacity-70",
          danger ? "text-red-text" : "text-green hover:text-green-dark",
        )}
      >
        {label}
        <span className="sr-only"> {who}</span>
      </button>
      {state && <FormMessage state={state} />}
    </form>
  );
}
