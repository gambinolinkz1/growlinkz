"use client";

import { cn } from "@/lib/utils";
import {
  BUSINESS_TYPES,
  type BusinessType,
} from "@/server/services/names-logic";

import { FieldError, fieldClass, labelClass } from "./form-fields";
import { NameIdeasPanel } from "./NameIdeasPanel";
import type { Field, NameCheck } from "./use-name-check";

/** The tab panel: description, type, optional ideas, the two names. */
export function NameCheckForm({ tool }: { tool: NameCheck }) {
  const { mode, description, type, first, backup } = tool.values;
  const { setDescription, setType, setFirst, setBackup } = tool.set;
  const { errors, result } = tool;
  const describedBy = (field: Field) =>
    errors?.[field] ? `name-check-${field}-error` : undefined;

  return (
    <form
      id="name-check-panel"
      role="tabpanel"
      aria-labelledby={`name-tab-${mode}`}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        tool.check();
      }}
      className="flex flex-col gap-3 rounded-[18px] border border-border bg-white p-5"
    >
      <label htmlFor="name-check-description" className={labelClass}>
        What does your business do?
      </label>
      <textarea
        id="name-check-description"
        rows={2}
        maxLength={300}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="We sell and rent apartments in Lekki and Ajah"
        aria-invalid={errors?.description ? true : undefined}
        aria-describedby={describedBy("description")}
        className={cn(fieldClass, "resize-y")}
      />
      <FieldError
        id="name-check-description-error"
        errors={errors?.description}
      />

      <label htmlFor="name-check-type" className={labelClass}>
        Business type
      </label>
      <select
        id="name-check-type"
        value={type}
        onChange={(e) => setType(e.target.value as BusinessType)}
        className={fieldClass}
      >
        {Object.entries(BUSINESS_TYPES).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>

      {mode === "suggest" && <NameIdeasPanel tool={tool} />}

      <label htmlFor="name-check-first" className={labelClass}>
        First choice
      </label>
      <input
        id="name-check-first"
        value={first}
        maxLength={120}
        onChange={(e) => setFirst(e.target.value)}
        placeholder="Crestgate Homes Limited"
        autoComplete="off"
        aria-invalid={errors?.first ? true : undefined}
        aria-describedby={describedBy("first")}
        className={fieldClass}
      />
      <FieldError id="name-check-first-error" errors={errors?.first} />

      <label htmlFor="name-check-backup" className={labelClass}>
        Backup name{" "}
        <span className="font-normal text-muted-foreground">
          (used if CAC rejects your first choice)
        </span>
      </label>
      <input
        id="name-check-backup"
        value={backup}
        maxLength={120}
        onChange={(e) => setBackup(e.target.value)}
        placeholder="Lekkivue Properties Limited"
        autoComplete="off"
        aria-invalid={errors?.backup ? true : undefined}
        aria-describedby={describedBy("backup")}
        className={fieldClass}
      />
      <FieldError id="name-check-backup-error" errors={errors?.backup} />

      <button
        type="submit"
        disabled={tool.checking}
        className="mt-1 min-h-11 cursor-pointer rounded-full bg-ink p-3.5 font-semibold text-white hover:bg-ink-2 disabled:cursor-wait disabled:opacity-80"
      >
        {tool.checking ? "Checking…" : "Check both names"}
      </button>
      <p
        aria-live="polite"
        className="text-sm font-semibold text-red-text empty:hidden"
      >
        {result.status === "error" ? result.message : ""}
      </p>
      <span className="text-xs text-muted-foreground">
        Free. This is a pre-check: CAC confirms the name when it’s reserved.
      </span>
    </form>
  );
}
