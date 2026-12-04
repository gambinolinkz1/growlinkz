"use client";

import Link from "next/link";
import { useRef, useState, useTransition, type KeyboardEvent } from "react";

import {
  checkNames,
  suggestNameIdeas,
  type NameCheckState,
} from "@/app/_actions/start-name-check";
import { cn } from "@/lib/utils";
import {
  BUSINESS_TYPES,
  FEELS,
  type BusinessType,
  type Feel,
} from "@/server/services/names-logic";
import type { NameIdeaResult } from "@/server/services/names";

import { NameResultCard } from "./NameResultCard";
import { ScumlCard } from "./ScumlCard";
import { TestDataNotice } from "./TestDataNotice";
import { IDEA_TAG } from "./verdict";

type Mode = "have" | "suggest";
type Field = "description" | "type" | "first" | "backup";

const MODES: { id: Mode; label: string }[] = [
  { id: "have", label: "I have names" },
  { id: "suggest", label: "Suggest names for me" },
];

const fieldClass =
  "w-full rounded-xl border border-border-strong bg-white p-3 text-base leading-normal text-ink placeholder:text-muted-foreground aria-invalid:border-red-text";
const labelClass = "text-sm font-semibold";

function FieldError({ id, errors }: { id: string; errors?: string[] }) {
  if (!errors?.length) return null;
  return (
    <p id={id} className="text-sm font-semibold text-red-text">
      {errors[0]}
    </p>
  );
}

export function NameCheckTool() {
  const [mode, setMode] = useState<Mode>("have");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<BusinessType>("LTD");
  const [first, setFirst] = useState("");
  const [backup, setBackup] = useState("");
  const [feels, setFeels] = useState<Feel[]>(["Trustworthy"]);
  const [ideas, setIdeas] = useState<NameIdeaResult[] | null>(null);
  const [ideasError, setIdeasError] = useState<string | null>(null);
  const [ideasTestData, setIdeasTestData] = useState(false);
  const [result, setResult] = useState<NameCheckState>({ status: "idle" });
  const [checking, startCheck] = useTransition();
  const [suggesting, startSuggest] = useTransition();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const resultsRef = useRef<HTMLDivElement>(null);

  const errors: Partial<Record<Field, string[]>> | undefined =
    result.status === "error" ? result.fieldErrors : undefined;

  function onTabKey(event: KeyboardEvent, index: number) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    const next = (index + (event.key === "ArrowRight" ? 1 : -1) + MODES.length) % MODES.length;
    setMode(MODES[next].id);
    tabRefs.current[next]?.focus();
  }

  function toggleFeel(feel: Feel) {
    setFeels((current) =>
      current.includes(feel) ? current.filter((f) => f !== feel) : [...current, feel],
    );
  }

  function suggest() {
    startSuggest(async () => {
      const state = await suggestNameIdeas({ description, type, feels });
      if (state.status === "error") {
        setIdeasError(state.message);
        setIdeas(null);
        return;
      }
      setIdeasError(null);
      setIdeas(state.ideas);
      setIdeasTestData(state.usesTestData);
    });
  }

  // Tapping an idea fills the first choice, then the backup.
  function pickIdea(name: string) {
    if (first === name || backup === name) return;
    if (!first) setFirst(name);
    else setBackup(name);
  }

  function check() {
    startCheck(async () => {
      const state = await checkNames({ description, type, first, backup });
      setResult(state);
      if (state.status === "done") {
        requestAnimationFrame(() => resultsRef.current?.focus());
      }
    });
  }

  const describedBy = (field: Field) =>
    errors?.[field] ? `name-check-${field}-error` : undefined;

  return (
    <>
      <section className="flex min-w-0 flex-[1_1_400px] flex-col gap-4">
        <div>
          <h1 className="text-[32px] leading-[1.1] font-bold sm:text-4xl">
            Find and check your business name
          </h1>
          <p className="mt-2 text-ink-3">
            Check two names before you pay CAC anything, see if you need SCUML,
            and get name ideas if you’re stuck.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="How do you want to start"
          className="inline-flex self-start rounded-full bg-toggle p-1"
        >
          {MODES.map((m, i) => (
            <button
              key={m.id}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`name-tab-${m.id}`}
              aria-selected={mode === m.id}
              aria-controls="name-check-panel"
              tabIndex={mode === m.id ? 0 : -1}
              onClick={() => setMode(m.id)}
              onKeyDown={(e) => onTabKey(e, i)}
              className={cn(
                "cursor-pointer rounded-full px-3.5 py-2.5 text-sm font-semibold whitespace-nowrap text-ink sm:px-[18px] sm:text-base",
                mode === m.id ? "bg-white" : "bg-transparent",
              )}
            >
              {m.label}
            </button>
          ))}
        </div>

        <form
          id="name-check-panel"
          role="tabpanel"
          aria-labelledby={`name-tab-${mode}`}
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            check();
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
          <FieldError id="name-check-description-error" errors={errors?.description} />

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

          {mode === "suggest" && (
            <>
              <fieldset className="flex flex-col gap-2">
                <legend className={cn(labelClass, "mb-2")}>Pick a feel</legend>
                <div className="flex flex-wrap gap-2">
                  {FEELS.map((feel) => {
                    const on = feels.includes(feel);
                    return (
                      <button
                        key={feel}
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggleFeel(feel)}
                        className={cn(
                          "min-h-10 cursor-pointer rounded-full border px-3.5 py-2 text-sm font-semibold",
                          on
                            ? "border-ink bg-ink text-white"
                            : "border-border-strong bg-white text-ink",
                        )}
                      >
                        {feel}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
              <button
                type="button"
                onClick={suggest}
                disabled={suggesting}
                className="min-h-11 cursor-pointer self-start rounded-full border border-ink bg-white px-5 py-2.5 font-semibold text-ink hover:bg-bg disabled:cursor-wait disabled:opacity-70"
              >
                {suggesting ? "Finding ideas…" : "Suggest names"}
              </button>
              <p aria-live="polite" className="text-sm font-semibold text-red-text empty:hidden">
                {ideasError ?? ""}
              </p>
              {ideas && (
                <div className="flex flex-col gap-2">
                  <p className={labelClass}>
                    Name ideas{" "}
                    <span className="font-normal text-muted-foreground">
                      · tap to use as first choice, then backup
                    </span>
                  </p>
                  {ideasTestData && (
                    <p className="text-xs text-amber-text">
                      Availability tags use test data for now.
                    </p>
                  )}
                  <ul className="flex flex-col gap-2">
                    {ideas.map((idea) => {
                      const used = idea.name === first || idea.name === backup;
                      const tag = IDEA_TAG[idea.verdict];
                      return (
                        <li key={idea.name}>
                          <button
                            type="button"
                            aria-pressed={used}
                            onClick={() => pickIdea(idea.name)}
                            className={cn(
                              "flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-left",
                              used
                                ? "border-lime bg-[#F1F7EC]"
                                : "border-border bg-white hover:bg-bg",
                            )}
                          >
                            <span className="min-w-0">
                              <span className="block font-bold">{idea.name}</span>
                              <span className="block text-[13px] text-muted-foreground">
                                {idea.why}
                              </span>
                            </span>
                            <span className={cn("text-xs font-bold", tag.className)}>
                              {tag.label}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </>
          )}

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
            disabled={checking}
            className="mt-1 min-h-11 cursor-pointer rounded-full bg-ink p-3.5 font-semibold text-white hover:bg-ink-2 disabled:cursor-wait disabled:opacity-80"
          >
            {checking ? "Checking…" : "Check both names"}
          </button>
          <p aria-live="polite" className="text-sm font-semibold text-red-text empty:hidden">
            {result.status === "error" ? result.message : ""}
          </p>
          <span className="text-xs text-muted-foreground">
            Free. This is a pre-check: CAC confirms the name when it’s reserved.
          </span>
        </form>
      </section>

      <section
        aria-label="Check results"
        className="flex min-w-0 flex-[1.3_1_520px] flex-col gap-4"
      >
        <div
          ref={resultsRef}
          tabIndex={-1}
          aria-live="polite"
          className="flex flex-col gap-4 outline-none"
        >
          {result.status === "done" ? (
            <>
              {result.report.usesTestData && <TestDataNotice />}
              <NameResultCard role="FIRST CHOICE" result={result.report.first} />
              <NameResultCard role="BACKUP" result={result.report.backup} />
              <ScumlCard result={result.report.scuml} description={description.trim()} />
              <article className="flex flex-wrap items-center justify-between gap-4 rounded-[18px] border border-border bg-white p-5">
                <div className="min-w-0">
                  <h2 className="text-xl font-bold break-words">
                    Ready to register {result.report.first.name}?
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    CAC + SCUML, handled by our accredited lawyer. Track every step.
                  </p>
                </div>
                <Link
                  href="/start/order"
                  className="min-h-11 rounded-full bg-green px-5 py-3 font-semibold text-white no-underline hover:bg-green-dark"
                >
                  Register it with us →
                </Link>
              </article>
            </>
          ) : (
            <div className="flex flex-col gap-2 rounded-[18px] border border-dashed border-border-strong bg-white/60 p-6">
              <h2 className="text-xl font-bold">Your results show here</h2>
              <p className="text-sm text-muted-foreground">
                We check each name against CAC, look for a matching domain and
                Instagram handle, and tell you if your business is likely to
                need SCUML.
              </p>
              <p className="text-xs text-muted-foreground">
                Pre-check and guidance only. CAC and our lawyer have the final say.
              </p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
