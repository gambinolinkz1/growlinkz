"use client";

import { useState } from "react";

import { Choices } from "@/components/logo/Choices";
import { fieldClass, labelClass } from "@/components/start/form-fields";
import { QR_TYPES, qrProblem, type CardQr } from "@/lib/cards/config";
import { cn } from "@/lib/utils";

import type { CardBuilderState } from "./use-card-builder";

/** What the code does and which side it goes on. */
export function QrSettings({ builder }: { builder: CardBuilderState }) {
  const { config, set } = builder;
  const { qr, details } = config;
  // So turning it off and on again keeps their choices.
  const [last, setLast] = useState<CardQr>(
    qr ?? { type: "vcard", side: "back", message: "" },
  );
  const change = (changes: Partial<CardQr>) => {
    const next = { ...(qr ?? last), ...changes };
    setLast(next);
    set({ qr: next });
  };
  const problem = qr && qrProblem(details, qr.type);

  return (
    <div className="mt-1 flex flex-col gap-3 border-t border-track pt-3">
      <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
        <input
          type="checkbox"
          checked={qr !== null}
          onChange={(e) => set({ qr: e.target.checked ? last : null })}
          className="size-[22px] flex-none accent-green"
        />
        Add a QR code
      </label>
      {qr && (
        <>
          <fieldset>
            <legend className={cn(labelClass, "mb-2")}>
              When scanned, it should…
            </legend>
            <div className="flex flex-col gap-1.5">
              {QR_TYPES.map(({ id, label, hint }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={qr.type === id}
                  onClick={() => change({ type: id })}
                  className={cn(
                    "min-h-11 cursor-pointer rounded-xl border px-3 py-2 text-left text-sm text-ink",
                    qr.type === id
                      ? "border-green bg-green-soft"
                      : "border-border bg-white",
                  )}
                >
                  <strong>{label}</strong>{" "}
                  <span className="text-ink-3">{hint}</span>
                </button>
              ))}
            </div>
          </fieldset>
          {problem && (
            <p
              role="note"
              className="rounded-xl bg-amber-soft px-3 py-2 text-sm font-semibold text-amber-text"
            >
              {problem}
            </p>
          )}
          {qr.type === "whatsapp" && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="card-message" className={labelClass}>
                First message
                <span className="font-normal text-muted-foreground">
                  {" "}
                  (optional)
                </span>
              </label>
              <input
                id="card-message"
                value={qr.message}
                maxLength={120}
                onChange={(e) => change({ message: e.target.value })}
                placeholder="Hi, I got your card"
                autoComplete="off"
                className={fieldClass}
              />
            </div>
          )}
          <Choices
            legend="Put it on the"
            options={[
              { id: "front", label: "Front" },
              { id: "back", label: "Back" },
            ]}
            value={qr.side}
            onChange={(side) => change({ side })}
          />
        </>
      )}
    </div>
  );
}
