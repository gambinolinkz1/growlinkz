import type { Metadata } from "next";

import { NameCheckTool } from "@/components/start/NameCheckTool";

export const metadata: Metadata = {
  title: "Check your business name and SCUML",
  description:
    "Free pre-check for your CAC business name, matching domain and Instagram handle, plus guidance on whether you need SCUML.",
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
