"use client";

import { Choices } from "@/components/logo/Choices";
import {
  FieldError,
  fieldClass,
  labelClass,
} from "@/components/start/form-fields";
import type { CardDetails } from "@/lib/cards/config";
import { MAX_NAME, MAX_TAGLINE, type LogoConfig } from "@/lib/logo/config";
import { cn } from "@/lib/utils";

import { QrSettings } from "./QrSettings";
import type { CardBuilderState } from "./use-card-builder";

type Field = {
  key: keyof CardDetails;
  label: string;
  placeholder: string;
  maxLength: number;
  type?: "tel" | "email" | "url";
  autoComplete: string;
};
const FIELDS: Field[] = [
  {
    key: "name",
    label: "Full name",
    placeholder: "Chioma Okeke",
    maxLength: 40,
    autoComplete: "name",
  },
  {
    key: "title",
    label: "Job title",
    placeholder: "Managing Director",
    maxLength: 40,
    autoComplete: "organization-title",
  },
  {
    key: "phone",
    label: "Phone / WhatsApp",
    placeholder: "0803 123 4567",
    maxLength: 24,
    type: "tel",
    autoComplete: "tel",
  },
  {
    key: "email",
    label: "Email",
    placeholder: "hello@crestgate.com.ng",
    maxLength: 60,
    type: "email",
    autoComplete: "email",
  },
  {
    key: "website",
    label: "Website",
    placeholder: "crestgate.com.ng",
    maxLength: 80,
    type: "url",
    autoComplete: "url",
  },
  {
    key: "address",
    label: "Address",
    placeholder: "Lekki, Lagos",
    maxLength: 90,
    autoComplete: "street-address",
  },
  {
    key: "instagram",
    label: "Instagram",
    placeholder: "@crestgatehomes",
    maxLength: 80,
    autoComplete: "off",
  },
];

const Optional = () => (
  <span className="font-normal text-muted-foreground"> (optional)</span>
);

/** Everything printed on the card. The preview follows as they type. */
export function CardForm({
  builder,
  ownLogo,
}: {
  builder: CardBuilderState;
  ownLogo: LogoConfig | null;
}) {
  const { config, set, errorFor, touch } = builder;
  const { details, logo, mode } = config;
  const setLogo = (changes: Partial<LogoConfig>) =>
    set({ logo: { ...logo, ...changes } });

  return (
    <section
      aria-labelledby="card-heading"
      className="flex min-w-0 flex-[1_1_320px] flex-col gap-3 rounded-[20px] border border-border bg-white p-[22px] lg:max-w-[380px]"
    >
      <h1 id="card-heading" className="text-[28px] leading-[1.1] font-bold">
        Your business card
      </h1>
      <p className="text-sm text-muted-foreground">
        {mode === "logo"
          ? "We’ve filled in your logo and brand colours. Add your details."
          : "Type your details and pick a design. You only pay if you keep it."}
      </p>

      {ownLogo && (
        <Choices
          legend="On the card"
          options={[
            { id: "logo", label: "My logo" },
            { id: "name", label: "Just my business name" },
          ]}
          value={mode}
          onChange={builder.setMode}
        />
      )}
      {mode === "name" && (
        <>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="card-business" className={labelClass}>
              Business name
            </label>
            <input
              id="card-business"
              value={logo.name}
              maxLength={MAX_NAME}
              onChange={(e) => setLogo({ name: e.target.value })}
              onBlur={() => touch("logo.name")}
              placeholder="Crestgate Homes"
              autoComplete="organization"
              aria-invalid={errorFor("logo.name") ? true : undefined}
              aria-describedby="card-business-error"
              className={fieldClass}
            />
            <FieldError
              id="card-business-error"
              errors={wrap(errorFor("logo.name"))}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="card-tagline" className={labelClass}>
              Tagline, on the back
              <Optional />
            </label>
            <input
              id="card-tagline"
              value={logo.tagline}
              maxLength={MAX_TAGLINE}
              onChange={(e) => setLogo({ tagline: e.target.value })}
              placeholder="Homes you can trust"
              autoComplete="off"
              className={fieldClass}
            />
          </div>
        </>
      )}

      {FIELDS.map(({ key, label, type = "text", ...input }) => {
        const error = errorFor(`details.${key}`);
        const id = `card-${key}`;
        return (
          <div key={key} className="flex flex-col gap-1.5">
            <label htmlFor={id} className={labelClass}>
              {label}
              {key !== "name" && <Optional />}
            </label>
            <input
              {...input}
              id={id}
              type={type}
              value={details[key]}
              onChange={(e) =>
                set({ details: { ...details, [key]: e.target.value } })
              }
              onBlur={() => touch(`details.${key}`)}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${id}-error` : undefined}
              className={cn(fieldClass, "min-w-0")}
            />
            <FieldError id={`${id}-error`} errors={wrap(error)} />
          </div>
        );
      })}
      <QrSettings builder={builder} />
    </section>
  );
}

const wrap = (error: string | undefined) => (error ? [error] : undefined);
