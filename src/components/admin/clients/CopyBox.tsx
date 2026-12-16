"use client";

import { useState } from "react";

import { outlineButton } from "@/components/admin/orders/form-styles";

export function CopyBox({ label, text }: { label: string; text: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      // Blocked by the browser: the text is there to select by hand.
      setCopied(false);
    }
  }
  return (
    <div className="flex flex-col items-start gap-2">
      <pre
        // Scrolls sideways, so the keyboard has to reach it.
        tabIndex={0}
        aria-label={label}
        className="max-h-72 w-full overflow-auto rounded-xl border border-border bg-bg p-3 font-mono text-xs"
      >
        {text}
      </pre>
      <button type="button" onClick={copy} className={outlineButton}>
        {copied ? "Copied" : `Copy ${label.toLowerCase()}`}
      </button>
    </div>
  );
}
