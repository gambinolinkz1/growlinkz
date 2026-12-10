import type { Metadata } from "next";
import { Suspense } from "react";

import { LogoFonts } from "@/components/logo/LogoFonts";
import { PublicLogoBuilder } from "@/components/logo/PublicLogoBuilder";
import { SetupHeader } from "@/components/start/SetupHeader";
import { idParam } from "@/lib/logo/links";
import { getLogoStart } from "@/server/services/logo-drafts";
import { logoOffer } from "@/server/services/logo-orders";

export const metadata: Metadata = {
  title: "Design your logo",
  description:
    "Describe your business, pick from free logo ideas, change the font, colours and icon, then add it to your order.",
  alternates: { canonical: "/start/logo" },
};

async function Builder({ searchParams }: PageProps<"/start/logo">) {
  const { check, design } = await searchParams;
  const [start, offer] = await Promise.all([
    getLogoStart({ checkId: idParam(check), draftId: idParam(design) }),
    logoOffer(),
  ]);
  return (
    <PublicLogoBuilder
      start={{ ...start, config: start.draft?.config ?? null }}
      draftId={start.draft?.id ?? null}
      checkId={start.checkId}
      priceKobo={offer?.priceKobo ?? null}
    />
  );
}

export default function LogoPage(props: PageProps<"/start/logo">) {
  return (
    <>
      <LogoFonts />
      <SetupHeader current={4} showDone={false} />
      <main id="main" className="mx-auto max-w-[1248px] px-4 py-8 sm:px-6">
        <Suspense fallback={<p role="status">Opening the logo builder…</p>}>
          <Builder {...props} />
        </Suspense>
      </main>
    </>
  );
}
