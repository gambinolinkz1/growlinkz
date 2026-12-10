"use client";

import { useActionState, useEffect, useRef } from "react";

import { saveOrderUpdate } from "@/app/_actions/order-admin";

import { ActionMessage } from "./ActionMessage";
import { control, field, outlineButton } from "./form-styles";

export function UpdateForm({ orderId }: { orderId: string }) {
  const [state, action, saving] = useActionState(saveOrderUpdate, null);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);

  return (
    <form ref={form} action={action} className="flex flex-col gap-3">
      <input type="hidden" name="orderId" value={orderId} />
      <label className={field}>
        Note or update
        <textarea
          name="message"
          rows={3}
          maxLength={1000}
          required
          className={control}
        />
      </label>
      <fieldset className="flex flex-col gap-1 text-sm">
        <legend className="sr-only">Who sees it</legend>
        <label className="flex min-h-11 items-center gap-2">
          <input
            type="radio"
            name="visibility"
            value="internal"
            defaultChecked
            className="size-5 accent-green"
          />
          Internal note: the team only
        </label>
        <label className="flex min-h-11 items-center gap-2">
          <input
            type="radio"
            name="visibility"
            value="public"
            className="size-5 accent-green"
          />
          Public update: shows on the customer’s tracker (not emailed)
        </label>
      </fieldset>
      <button
        type="submit"
        disabled={saving}
        className={`${outlineButton} self-start`}
      >
        {saving ? "Adding…" : "Add"}
      </button>
      <ActionMessage state={state} />
    </form>
  );
}
