"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { SERVICES } from "./content";

const number = (index: number) => String(index + 1).padStart(2, "0");

export function ServiceTabs() {
  return (
    <Tabs
      defaultValue="0"
      orientation="vertical"
      className="flex flex-wrap items-stretch gap-8"
    >
      <TabsList
        aria-label="Services"
        className="flex h-fit w-full flex-[1_1_320px] flex-col items-stretch gap-2 rounded-none bg-transparent p-0"
      >
        {SERVICES.map((service, index) => (
          <TabsTrigger
            key={service.title}
            value={String(index)}
            className="h-auto flex-none cursor-pointer justify-start gap-4 rounded-2xl border border-border bg-bg px-5 py-[18px] text-left text-ink not-data-active:hover:border-ink hover:text-ink data-active:hover:text-white focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green data-active:border-ink data-active:bg-ink data-active:text-white data-active:shadow-none"
          >
            <span className="font-heading text-[15px] font-bold opacity-70">
              {number(index)}
            </span>
            <span className="font-heading text-[21px] font-semibold whitespace-normal">
              {service.title}
            </span>
          </TabsTrigger>
        ))}
      </TabsList>
      {SERVICES.map((service, index) => (
        <TabsContent
          key={service.title}
          value={String(index)}
          data-surface="dark"
          className="flex min-w-0 flex-[2_1_480px] flex-col gap-[18px] rounded-3xl bg-ink p-7 text-base text-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green motion-safe:animate-fade-up sm:p-10"
        >
          <span className="font-heading font-bold text-lime">
            {number(index)} / {number(SERVICES.length - 1)}
          </span>
          <h3 className="text-[28px] font-bold text-white sm:text-[34px]">
            {service.title}
          </h3>
          <p className="max-w-[560px] text-lg text-on-dark">{service.body}</p>
          <ul className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {service.points.map((point) => (
              <li key={point} className="flex gap-2.5 text-[15px]">
                <span aria-hidden="true" className="font-bold text-lime">
                  ✓
                </span>
                {point}
              </li>
            ))}
          </ul>
          <div className="mt-auto border-t border-line-dark pt-[18px] text-[15px] text-on-dark-muted">
            Result you’ll see:{" "}
            <span className="font-semibold text-white">{service.result}</span>
          </div>
        </TabsContent>
      ))}
    </Tabs>
  );
}
