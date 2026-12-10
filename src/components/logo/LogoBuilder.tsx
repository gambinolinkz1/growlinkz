"use client";

import type { ReactNode } from "react";

import type { LogoConfig } from "@/lib/logo/config";

import { BrandForm } from "./BrandForm";
import { LogoEditor } from "./LogoEditor";
import { LogoIdeas } from "./LogoIdeas";
import { LogoStage } from "./LogoPreview";
import { useLogoBuilder, type LogoStart } from "./use-logo-builder";

/**
 * Describe → pick an idea → edit. `children` gets the finished logo (null
 * while it has a problem) and draws what happens next: order, add or replace.
 */
export function LogoBuilder({
  start,
  watermark = true,
  children,
}: {
  start: LogoStart;
  /** Off for our own team only. */
  watermark?: boolean;
  children: (logo: LogoConfig | null) => ReactNode;
}) {
  const { ideasRef, editorRef, config, ideas, ...builder } =
    useLogoBuilder(start);

  return (
    <div className="flex flex-wrap items-start gap-6">
      <BrandForm
        details={builder.details}
        onChange={builder.setDetails}
        onGenerate={builder.generate}
        generating={builder.generating}
        error={builder.error}
        hasIdeas={ideas.length > 0}
      />
      <div className="flex min-w-0 flex-[2_1_620px] flex-col gap-6 max-sm:basis-full">
        {config && (
          <section
            aria-labelledby="editor-heading"
            className="flex flex-col gap-4"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2
                id="editor-heading"
                ref={editorRef}
                tabIndex={-1}
                className="text-xl font-bold outline-none"
              >
                Your logo
              </h2>
              {ideas.length > 0 && (
                <button
                  type="button"
                  onClick={() => ideasRef.current?.focus()}
                  className="min-h-11 cursor-pointer text-sm font-semibold text-green hover:text-green-dark"
                >
                  Back to the ideas ↓
                </button>
              )}
            </div>
            <LogoStage config={config} watermark={watermark} />
            <p
              role="alert"
              className="rounded-xl bg-red-soft px-3.5 py-2.5 text-sm font-semibold text-red-text empty:hidden"
            >
              {builder.problem}
            </p>
            <LogoEditor config={config} onChange={builder.setConfig} />
            {children(builder.ready)}
          </section>
        )}
        {(!config || ideas.length > 0) && (
          <LogoIdeas
            ideas={ideas}
            onPick={builder.pick}
            onShowMore={builder.canShowMore ? builder.showMore : null}
            headingRef={ideasRef}
          />
        )}
        <p className="text-[13px] text-muted-foreground">
          Icons and fonts come from open libraries (
          <a
            href="/logo-fonts/LICENSES.txt"
            className="font-semibold text-green hover:text-green-dark"
          >
            licences
          </a>
          ), so another business may use the same symbol. Want to trademark your
          logo? Ask us for a trademark check first.
        </p>
      </div>
    </div>
  );
}
