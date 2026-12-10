"use client";

import { useActionState } from "react";

import { lookUpTracker } from "@/app/_actions/track-order";

const input =
  "min-h-11 w-full rounded-xl border border-border-strong bg-white px-3 py-2.5 text-ink aria-invalid:border-red-text";

export function TrackLookupForm() {
  const [state, action, pending] = useActionState(lookUpTracker, null);
  const errors = state?.status === "error" ? state.fieldErrors : undefined;

  if (state?.status === "sent") {
    return (
      <p role="status" className="rounded-xl bg-green-soft p-4 text-green-dark">
        If that order number and email match a paid order, we’ve emailed the
        tracking link to that address. It can take a few minutes to arrive.
      </p>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-3" noValidate>
      <label className="flex flex-col gap-1 text-sm font-semibold">
        Order number
        <input
          name="number"
          placeholder="GL-0012"
          autoComplete="off"
          aria-invalid={errors?.number ? true : undefined}
          aria-describedby={errors?.number ? "number-error" : undefined}
          className={input}
        />
        {errors?.number && (
          <span id="number-error" className="font-normal text-red-text">
            {errors.number[0]}
          </span>
        )}
      </label>
      <label className="flex flex-col gap-1 text-sm font-semibold">
        Email
        <input
          name="email"
          type="email"
          autoComplete="email"
          aria-invalid={errors?.email ? true : undefined}
          aria-describedby={errors?.email ? "email-error" : undefined}
          className={input}
        />
        {errors?.email && (
          <span id="email-error" className="font-normal text-red-text">
            {errors.email[0]}
          </span>
        )}
      </label>
      <button
        type="submit"
        disabled={pending}
        className="min-h-11 cursor-pointer rounded-full bg-ink px-5 py-2.5 font-semibold text-white hover:bg-ink-2 disabled:opacity-70"
      >
        {pending ? "Sending…" : "Email me the link"}
      </button>
      <p role="status" className="text-sm text-red-text empty:hidden">
        {state?.status === "error" && !errors ? state.message : ""}
      </p>
    </form>
  );
}
