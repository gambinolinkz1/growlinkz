import type { Metadata } from "next";
import { Suspense } from "react";

import { NameCheckTool } from "@/components/start/NameCheckTool";
import { SavedLogoNotice } from "@/components/start/SavedLogo";
import { SetupHeader } from "@/components/start/SetupHeader";

export const metadata: Metadata = {
  title: "Check your business name and SCUML",
  description:
    "Free pre-check of your business name against naming rules, a matching domain lookup, and guidance on whether you need SCUML.",
  alternates: { canonical: "/start" },
};

export default function StartPage() {
  return (
    <>
      <SetupHeader current={1} />
      <main
        id="main"
        className="mx-auto flex max-w-[1248px] flex-wrap items-start gap-6 px-6 py-8"
      >
        <Suspense fallback={null}>
          <SavedLogoNotice />
        </Suspense>
        <NameCheckTool />
      </main>
    </>
  );
}
