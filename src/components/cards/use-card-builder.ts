"use client";

import { useEffect, useState } from "react";

import { makeCardQr } from "@/app/_actions/cards";
import {
  cardConfigSchema,
  nameOnlyLogo,
  type CardConfig,
} from "@/lib/cards/config";
import type { QrDrawing } from "@/lib/cards/layout";
import type { LogoConfig } from "@/lib/logo/config";
import { cardQrRequestSchema } from "@/lib/validation/card";

type Code = QrDrawing & { content: string };

/** The server draws the code, shortly after they stop typing. */
function useCardQr({ logo, details, qr }: CardConfig): Code | null {
  const request = { business: logo.name, details, qr };
  const key =
    qr && cardQrRequestSchema.safeParse(request).success
      ? JSON.stringify(request)
      : null;
  const [made, setMade] = useState<{ key: string; code: Code } | null>(null);

  useEffect(() => {
    if (!key) return;
    let current = true;
    const timer = setTimeout(() => {
      makeCardQr(JSON.parse(key)).then(
        (result) => {
          if (current && result.ok) setMade({ key, code: result.data });
        },
        // Offline: the plate stays empty and the next change tries again.
        () => {},
      );
    }, 300);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [key]);

  return made && made.key === key ? made.code : null;
}

/** The card being edited, what's wrong with it, and its QR code. */
export function useCardBuilder(start: CardConfig, ownLogo: LogoConfig | null) {
  const [config, setConfig] = useState(start);
  const [showAll, setShowAll] = useState(false);
  const [touched, setTouched] = useState<ReadonlySet<string>>(new Set());
  const code = useCardQr(config);

  const parsed = cardConfigSchema.safeParse(config);
  const problems = new Map<string, string>();
  for (const { path, message } of parsed.error?.issues ?? []) {
    const key = path.join(".");
    if (!problems.has(key)) problems.set(key, message);
  }

  return {
    config,
    code,
    /** Ready to save, or null while something needs fixing. */
    ready: parsed.success ? parsed.data : null,
    /** The first thing to fix, once they've tried to save. */
    shownProblem: (showAll && [...problems.values()][0]) || null,
    set(changes: Partial<CardConfig>) {
      setConfig((now) => {
        const next = { ...now, ...changes };
        // A plain name is in the card's own font.
        return next.mode === "name"
          ? { ...next, logo: { ...next.logo, font: next.font } }
          : next;
      });
    },
    setMode(mode: CardConfig["mode"]) {
      setConfig((now) => {
        if (mode === now.mode) return now;
        if (mode === "logo") {
          return ownLogo ? { ...now, mode, logo: ownLogo } : now;
        }
        return {
          ...now,
          mode,
          logo: nameOnlyLogo(now.logo.name, now, now.logo.tagline),
        };
      });
    },
    /** Says what's wrong with a field once they've left it, or tried to save. */
    errorFor: (key: string) =>
      showAll || touched.has(key) ? problems.get(key) : undefined,
    touch: (key: string) => setTouched((now) => new Set(now).add(key)),
    showProblems: () => setShowAll(true),
  };
}
export type CardBuilderState = ReturnType<typeof useCardBuilder>;
