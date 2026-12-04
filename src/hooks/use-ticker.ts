"use client";

import { useEffect, useState } from "react";

import { useReducedMotion } from "@/hooks/use-reduced-motion";

/** Counts up every `intervalMs`; stays at 0 under prefers-reduced-motion. */
export function useTicker(intervalMs: number) {
  const reducedMotion = useReducedMotion();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (reducedMotion) return;
    const id = setInterval(() => setTick((t) => t + 1), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs, reducedMotion]);

  return reducedMotion ? 0 : tick;
}
