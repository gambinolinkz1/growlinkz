import Link from "next/link";

import { cn } from "@/lib/utils";

import { Container } from "./Container";
import { LINKS, SAMPLE_LEADS, type LeadStatus } from "./content";
import { Eyebrow } from "./Eyebrow";

const STATUS_STYLES: Record<LeadStatus, string> = {
  New: "bg-green-soft text-green-dark",
  Contacted: "bg-amber-soft text-amber-text",
  "Inspection booked": "bg-blue-soft text-blue-text",
};

const ROW_DELAYS = [
  "[animation-delay:0s]",
  "[animation-delay:.1s]",
  "[animation-delay:.2s]",
  "[animation-delay:.3s]",
  "[animation-delay:.4s]",
];

export function PortalPreview() {
  return (
    <section
      id="dashboard"
      aria-labelledby="portal-title"
      data-surface="dark"
      className="bg-ink text-bg"
    >
      <Container className="flex flex-wrap items-center gap-12 py-16 sm:py-24">
        <div className="min-w-0 flex-[1_1_380px]">
          <Eyebrow className="text-lime">Your client portal</Eyebrow>
          <h2
            id="portal-title"
            className="mb-4 text-[34px] leading-[1.08] font-bold text-white sm:text-[46px]"
          >
            See where every customer comes from.
          </h2>
          <p className="mb-[26px] text-lg text-on-dark">
            Log in any time to see your leads, ad results and social growth in
            one place. No more guessing which post or ad actually sold.
          </p>
          <Link
            href={LINKS.signIn}
            className="inline-block rounded-full bg-lime px-6 py-[15px] font-semibold text-ink no-underline hover:bg-[#b8e8a0]"
          >
            See a demo portal
          </Link>
        </div>
        <div className="min-w-0 flex-[1_1_560px] overflow-hidden rounded-[22px] bg-white text-ink">
          <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
            <span className="flex items-center gap-2 font-semibold">
              <span className="size-2 rounded-full bg-green motion-safe:animate-ping-ring" />
              Live leads
            </span>
            <span className="rounded-full bg-chip px-2.5 py-1 text-xs text-muted-foreground">
              Sample data
            </span>
          </div>
          <div
            className="overflow-x-auto"
            tabIndex={0}
            role="region"
            aria-label="Sample leads table"
          >
            <table className="w-full min-w-[460px] border-collapse text-sm whitespace-nowrap">
              <thead>
                <tr className="text-left text-muted-foreground">
                  <th scope="col" className="px-5 py-3 font-medium">
                    Name
                  </th>
                  <th scope="col" className="px-2 py-3 font-medium">
                    Interest
                  </th>
                  <th scope="col" className="px-2 py-3 font-medium">
                    Source
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {SAMPLE_LEADS.map((lead, index) => (
                  <tr
                    key={lead.name}
                    className={cn(
                      "border-t border-track motion-safe:animate-fade-up",
                      ROW_DELAYS[index],
                    )}
                  >
                    <td className="px-5 py-3 font-semibold">{lead.name}</td>
                    <td className="px-2 py-3">{lead.interest}</td>
                    <td className="px-2 py-3">{lead.source}</td>
                    <td className="px-5 py-3">
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-[3px] text-xs font-semibold whitespace-nowrap",
                          STATUS_STYLES[lead.status],
                        )}
                      >
                        {lead.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Container>
    </section>
  );
}
