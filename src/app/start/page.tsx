import type { Metadata } from "next";

import { NameCheckTool } from "@/components/start/NameCheckTool";

export const metadata: Metadata = {
  title: "Check your business name and SCUML",
  description:
    "Free pre-check of your business name against naming rules, a matching domain lookup, and guidance on whether you need SCUML.",
  alternates: { canonical: "/start" },
};

export default function StartPage() {
  return (
    <main
      id="main"
      className="mx-auto flex max-w-[1248px] flex-wrap items-start gap-6 px-6 py-8"
    >
      <NameCheckTool />
    </main>
  );
}
