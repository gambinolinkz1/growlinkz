"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

import {
  formatPriceK,
  planPriceK,
  type BillingCycle as Cycle,
} from "@/lib/pricing";
import { cn } from "@/lib/utils";

const BillingContext = createContext<{
  cycle: Cycle;
  setCycle: (cycle: Cycle) => void;
}>({ cycle: "monthly", setCycle: () => {} });

export function BillingCycleProvider({ children }: { children: ReactNode }) {
  const [cycle, setCycle] = useState<Cycle>("monthly");
  return (
    <BillingContext.Provider value={{ cycle, setCycle }}>
      {children}
    </BillingContext.Provider>
  );
}

const OPTIONS: { id: Cycle; label: string }[] = [
  { id: "monthly", label: "Monthly" },
  { id: "quarterly", label: "Quarterly · save 10%" },
];

export function BillingToggle() {
  const { cycle, setCycle } = useContext(BillingContext);
  return (
    <div
      role="group"
      aria-label="Billing"
      className="inline-flex rounded-full bg-toggle p-1"
    >
      {OPTIONS.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={cycle === option.id}
          onClick={() => setCycle(option.id)}
          className={cn(
            "min-h-11 cursor-pointer rounded-full px-5 py-2.5 font-semibold text-ink",
            cycle === option.id ? "bg-white" : "bg-transparent",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function PlanPrice({ monthlyK }: { monthlyK: number }) {
  const { cycle } = useContext(BillingContext);
  const price = formatPriceK(planPriceK(monthlyK, cycle));
  return (
    <div>
      <span
        key={price}
        className="inline-block font-heading text-[46px] font-bold motion-safe:animate-fade-up"
      >
        {price}
      </span>
      <span className="opacity-80"> /month</span>
      <div className="text-[13px] opacity-75">
        {cycle === "quarterly" ? "Billed every 3 months" : "Billed monthly"}
      </div>
    </div>
  );
}
