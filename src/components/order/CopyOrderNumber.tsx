"use client";

import { useEffect, useState } from "react";

export function CopyOrderNumber({ number }: { number: string }) {
  const [result, setResult] = useState<"Copied" | "Couldn’t copy" | null>(null);

  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => setResult(null), 2_000);
    return () => clearTimeout(timer);
  }, [result]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(number);
      setResult("Copied");
    } catch {
      setResult("Couldn’t copy");
    }
  }

  return (
    <div className="inline-flex items-center rounded-full border border-border bg-bg pl-4">
      <span className="font-heading font-bold">
        <span className="sr-only">Order number </span>
        {number}
      </span>
      {/* Fixed width, so the label can change without moving anything. */}
      <button
        type="button"
        onClick={copy}
        className="min-h-11 w-[124px] cursor-pointer rounded-full text-sm font-semibold text-green hover:text-green-dark"
      >
        <span
          key={result}
          className={result ? "inline-block animate-fade-up" : ""}
        >
          {result === "Copied" && <span aria-hidden="true">✓ </span>}
          {result ?? "Copy"}
        </span>
        {!result && <span className="sr-only"> order number</span>}
      </button>
      <span role="status" className="sr-only">
        {result}
      </span>
    </div>
  );
}
