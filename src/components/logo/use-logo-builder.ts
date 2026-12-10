"use client";

import { useRef, useState, useTransition } from "react";

import { readBrief } from "@/app/_actions/logo";
import type { LogoBriefInput } from "@/lib/logo/brief";
import type { PaletteId } from "@/lib/logo/color";
import { fontsFor, logoConfigSchema, type LogoConfig } from "@/lib/logo/config";
import {
  generateLogos,
  MAX_PAGES,
  type LogoRequest,
} from "@/lib/logo/generate";
import type { IndustryId } from "@/lib/logo/industries";

export type BrandDetails = LogoBriefInput & {
  name: string;
  tagline: string;
  palette: PaletteId | null;
};

export type LogoStart = {
  name: string;
  description: string;
  industry: IndustryId | null;
  config: LogoConfig | null;
};

/** Brand details → ideas → the one being edited. */
export function useLogoBuilder(start: LogoStart) {
  const [details, setDetails] = useState<BrandDetails>({
    name: start.config?.name ?? start.name,
    tagline: start.config?.tagline ?? "",
    description: start.description,
    industry: start.industry,
    moods: [],
    palette: null,
  });
  const [request, setRequest] = useState<LogoRequest | null>(null);
  const [pages, setPages] = useState(0);
  const [config, setConfig] = useState<LogoConfig | null>(start.config);
  const [error, setError] = useState<string | null>(null);
  const [generating, startGenerating] = useTransition();
  const ideasRef = useRef<HTMLHeadingElement>(null);
  const editorRef = useRef<HTMLHeadingElement>(null);

  // Rules and a seed: working them out again always gives the same logos.
  const ideas = request
    ? Array.from({ length: pages }, (_, page) =>
        generateLogos(request, page),
      ).flat()
    : [];

  function generate() {
    const name = details.name.trim().replace(/\s+/g, " ").normalize("NFC");
    const tagline = details.tagline
      .trim()
      .replace(/\s+/g, " ")
      .normalize("NFC");
    if (!name) {
      setError("Enter your business name.");
      return;
    }
    if (fontsFor(name + tagline).length === 0) {
      setError(
        "None of our fonts can write that. Use letters, numbers and simple punctuation.",
      );
      return;
    }
    setError(null);
    startGenerating(async () => {
      const { description, industry, moods, palette } = details;
      const brief = await readBrief({ description, industry, moods });
      if (!brief.ok) {
        setError(brief.message);
        return;
      }
      setRequest({ name, tagline, brief: brief.data, palette });
      setPages(1);
      requestAnimationFrame(() => ideasRef.current?.focus());
    });
  }

  function pick(idea: LogoConfig) {
    setConfig(idea);
    requestAnimationFrame(() => editorRef.current?.focus());
  }

  const checked = config && logoConfigSchema.safeParse(config);
  return {
    details,
    setDetails,
    generate,
    generating,
    error,
    ideas,
    canShowMore: pages > 0 && pages < MAX_PAGES,
    showMore: () => setPages((shown) => shown + 1),
    config,
    setConfig,
    pick,
    /** The tidied config, or why it can't be used yet. */
    ready: checked?.success ? checked.data : null,
    problem:
      checked && !checked.success ? checked.error.issues[0].message : null,
    ideasRef,
    editorRef,
  };
}
