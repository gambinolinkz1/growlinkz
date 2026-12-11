"use client";

import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";

import { formatNaira } from "@/lib/money";

import { celebrate } from "./celebrate";
import { ConfirmationCard, confirmationTitle } from "./ConfirmationCard";
import { CopyOrderNumber } from "./CopyOrderNumber";
import { NextSteps } from "./NextSteps";
import { primaryLink } from "./OrderMessage";

/** Circle 0–500ms, tick 350–850ms, then the text. CSS only: plays on mount. */
export function PaidCard({
  orderId,
  trackerHref,
  number,
  totalKobo,
  brandingOnly,
  whatsapp,
}: {
  orderId: string;
  /** The private tracker link: it's also in the receipt email. */
  trackerHref: string;
  number: string;
  totalKobo: number;
  brandingOnly: boolean;
  whatsapp: ReactNode;
}) {
  const circle = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (circle.current) void celebrate(circle.current, orderId);
    }, 600);
    return () => clearTimeout(timer);
  }, [orderId]);

  return (
    <ConfirmationCard
      icon={
        <span
          ref={circle}
          className="grid size-20 animate-spring-in place-items-center rounded-full bg-green"
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="size-11 fill-none stroke-white"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path
              d="M5.5 12.5l4.2 4.2L18.5 8"
              pathLength="1"
              strokeDasharray="1.1"
              className="animate-draw"
              style={{ animationDelay: "350ms" }}
            />
          </svg>
        </span>
      }
    >
      <h1
        className={`${confirmationTitle} animate-fade-up`}
        style={{ animationDelay: "600ms" }}
      >
        Payment received
      </h1>
      <p
        className="animate-fade-up font-heading text-[30px] leading-none font-bold text-green"
        style={{ animationDelay: "700ms" }}
      >
        {formatNaira(totalKobo)}
      </p>
      <div className="animate-fade-up" style={{ animationDelay: "800ms" }}>
        <CopyOrderNumber number={number} />
      </div>
      {/* Opens smoothly from the shorter "Confirming" card. */}
      <div className="-mx-1 grid animate-expand self-stretch">
        <div className="flex min-h-0 flex-col items-center gap-3 overflow-hidden p-1">
          <p
            className="mb-3 animate-fade-up text-sm text-ink-3"
            style={{ animationDelay: "900ms" }}
          >
            We’re emailing your receipt with your private tracking link.{" "}
            {brandingOnly
              ? "Your files will be on that page, usually within a few minutes."
              : "We’ll ask for your documents on that page."}
          </p>
          {!brandingOnly && <NextSteps startMs={1000} />}
          <div
            className="mt-4 flex w-full animate-fade-up flex-col items-center gap-2"
            style={{ animationDelay: "1000ms" }}
          >
            <Link
              href={trackerHref}
              className={`${primaryLink} w-full justify-center`}
            >
              {brandingOnly ? "Get your files" : "Track your order"}
            </Link>
            {whatsapp}
          </div>
        </div>
      </div>
    </ConfirmationCard>
  );
}
