"use client";

import { useActionState, useEffect } from "react";

import {
  requestAudit,
  type AuditFormState,
} from "@/app/_actions/request-audit";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { trackLead } from "@/lib/analytics";

const inputClass =
  "h-auto rounded-xl border-0 bg-white px-4 py-3.5 text-base leading-normal text-ink placeholder:text-muted-foreground focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white aria-invalid:outline-2 aria-invalid:outline-amber aria-invalid:ring-0 md:text-base";

const initialState: AuditFormState = { status: "idle" };

function FieldError({ id, errors }: { id: string; errors?: string[] }) {
  if (!errors?.length) return null;
  return (
    <p id={id} className="text-sm font-semibold text-amber-soft">
      {errors[0]}
    </p>
  );
}

export function AuditForm() {
  const [state, formAction, pending] = useActionState(
    requestAudit,
    initialState,
  );

  useEffect(() => {
    if (state.status === "success") trackLead("audit-form");
  }, [state.status]);

  if (state.status === "success") {
    return (
      <div role="status" className="rounded-2xl bg-white/10 p-6">
        <p className="mb-1 font-heading text-2xl font-bold">
          Thanks — we’ve got it.
        </p>
        <p className="text-on-green">
          We’ll message you on WhatsApp within 48 hours with your mock-up and
          90-day plan.
        </p>
      </div>
    );
  }

  const errors = state.status === "error" ? state.fieldErrors : undefined;
  const values = state.status === "error" ? state.values : undefined;

  return (
    // Remount on each result so the fields keep what the visitor typed.
    <form
      key={JSON.stringify(state)}
      action={formAction}
      noValidate
      className="relative flex flex-col gap-2.5"
    >
      <Label htmlFor="audit-business" className="text-sm font-semibold">
        Business name or Instagram handle
      </Label>
      <Input
        id="audit-business"
        name="business"
        placeholder="@yourbusiness"
        autoComplete="organization"
        required
        maxLength={100}
        defaultValue={values?.business}
        aria-invalid={errors?.business ? true : undefined}
        aria-describedby={errors?.business ? "audit-business-error" : undefined}
        className={inputClass}
      />
      <FieldError id="audit-business-error" errors={errors?.business} />

      <Label htmlFor="audit-whatsapp" className="text-sm font-semibold">
        WhatsApp number
      </Label>
      <Input
        id="audit-whatsapp"
        name="whatsapp"
        type="tel"
        placeholder="+234"
        autoComplete="tel"
        required
        maxLength={24}
        defaultValue={values?.whatsapp}
        aria-invalid={errors?.whatsapp ? true : undefined}
        aria-describedby={errors?.whatsapp ? "audit-whatsapp-error" : undefined}
        className={inputClass}
      />
      <FieldError id="audit-whatsapp-error" errors={errors?.whatsapp} />

      {/* Honeypot for bots; hidden from people and assistive tech. */}
      <div
        aria-hidden="true"
        className="absolute -left-[9999px] h-px w-px overflow-hidden"
      >
        <label htmlFor="audit-website">Website</label>
        <input
          id="audit-website"
          name="website"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="mt-1.5 min-h-11 cursor-pointer rounded-full bg-ink p-[15px] text-base leading-normal font-semibold text-white hover:bg-ink-2 focus-visible:outline-white disabled:cursor-wait disabled:opacity-80"
      >
        {pending ? "Sending…" : "Request my audit"}
      </button>
      <p
        aria-live="polite"
        className="min-h-0 text-sm font-semibold empty:hidden"
      >
        {state.status === "error" ? state.message : ""}
      </p>
    </form>
  );
}
