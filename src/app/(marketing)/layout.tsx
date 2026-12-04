import type { ReactNode } from "react";

import { Analytics } from "@/components/analytics/Analytics";
import { ConsentBanner } from "@/components/analytics/ConsentBanner";

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <ConsentBanner />
      <Analytics />
    </>
  );
}
