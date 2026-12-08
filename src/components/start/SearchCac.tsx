"use client";

import { useState } from "react";

const CAC_SEARCH_URL = "https://search.cac.gov.ng";

/** CAC's public search is for people, not servers, so we hand it over. */
export function SearchCac({ name }: { name: string }) {
  // Remembers which name was copied, so a new check resets the label.
  const [copied, setCopied] = useState<{ name: string; ok: boolean }>();
  const status = copied?.name === name ? copied : undefined;

  async function copy() {
    try {
      await navigator.clipboard.writeText(name);
      setCopied({ name, ok: true });
    } catch {
      setCopied({ name, ok: false });
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-semibold">
      <button
        type="button"
        onClick={copy}
        className="min-h-11 cursor-pointer rounded-full border border-border-strong bg-white px-4 py-2 text-ink hover:bg-bg"
      >
        Copy name <span className="sr-only">{name}</span>
      </button>
      <a
        href={CAC_SEARCH_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-11 items-center text-green underline-offset-2 hover:text-green-dark hover:underline"
      >
        Search CAC yourself →
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
      <span role="status" className="text-muted-foreground empty:hidden">
        {status
          ? status.ok
            ? "Copied"
            : "Couldn’t copy. Select the name above."
          : ""}
      </span>
    </div>
  );
}
