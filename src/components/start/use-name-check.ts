"use client";

import { useRef, useState, useTransition } from "react";

import {
  checkNames,
  suggestNameIdeas,
  type NameCheckState,
} from "@/app/_actions/start-name-check";
import type { BusinessType, Feel } from "@/server/services/names-logic";
import type { NameIdeaResult } from "@/server/services/names";

export type Mode = "have" | "suggest";
export type Field = "description" | "type" | "first" | "backup";

/** All state and actions behind the /start name check. */
export function useNameCheck() {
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
  // The type the shown results were checked with, for the register message.
  const [checkedType, setCheckedType] = useState<BusinessType>("LTD");
  const [checking, startCheck] = useTransition();
  const [suggesting, startSuggest] = useTransition();
  const resultsRef = useRef<HTMLDivElement>(null);

  const errors: Partial<Record<Field, string[]>> | undefined =
    result.status === "error" ? result.fieldErrors : undefined;

  function toggleFeel(feel: Feel) {
    setFeels((current) =>
      current.includes(feel)
        ? current.filter((f) => f !== feel)
        : [...current, feel],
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
    const checking = type;
    startCheck(async () => {
      const state = await checkNames({ description, type, first, backup });
      setResult(state);
      if (state.status === "done") {
        setCheckedType(checking);
        requestAnimationFrame(() => resultsRef.current?.focus());
      }
    });
  }

  return {
    values: { mode, description, type, first, backup, feels },
    set: { setMode, setDescription, setType, setFirst, setBackup },
    ideas: { ideas, ideasError, ideasTestData, suggesting },
    result,
    checkedType,
    errors,
    checking,
    resultsRef,
    toggleFeel,
    suggest,
    pickIdea,
    check,
  };
}

export type NameCheck = ReturnType<typeof useNameCheck>;
