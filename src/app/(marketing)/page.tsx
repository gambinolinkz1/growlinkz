import type { Metadata } from "next";

import { AuditCta } from "@/components/marketing/AuditCta";
import { AuditForm } from "@/components/marketing/AuditForm";
import { Faq } from "@/components/marketing/Faq";
import { Footer } from "@/components/marketing/Footer";
import { Header } from "@/components/marketing/Header";
import { Hero } from "@/components/marketing/Hero";
import { HowItWorks } from "@/components/marketing/HowItWorks";
import { OurWork } from "@/components/marketing/OurWork";
import { PortalPreview } from "@/components/marketing/PortalPreview";
import { Pricing } from "@/components/marketing/Pricing";
import { ServiceMarquee } from "@/components/marketing/ServiceMarquee";
import { Services } from "@/components/marketing/Services";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-bg text-base leading-[1.55] text-ink">
      <a
        href="#main"
        className="sr-only z-50 rounded-full bg-lime px-4 py-2 font-semibold text-ink focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <div data-surface="dark" className="bg-ink text-bg">
        <Header />
      </div>
      <main id="main">
        <div data-surface="dark" className="bg-ink text-bg">
          <Hero />
          <ServiceMarquee />
        </div>
        <OurWork />
        <Services />
        <HowItWorks />
        <PortalPreview />
        <Pricing />
        <Faq />
        <AuditCta form={<AuditForm />} />
      </main>
      <Footer />
    </div>
  );
}
