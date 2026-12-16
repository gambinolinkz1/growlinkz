import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { RequestStatusForm } from "@/components/admin/clients/RequestStatusForm";
import { EmptyState } from "@/components/portal/EmptyState";
import { card } from "@/components/portal/styles";
import { formatAgo } from "@/lib/lagos-time";
import { requireAdminSection } from "@/server/access";
import { ForbiddenError } from "@/server/errors";
import { listInbox } from "@/server/services/change-requests";

export const metadata: Metadata = { title: "Inbox", robots: { index: false } };

/** Change requests for now. Comments and DMs join once Meta is connected. */
export default async function InboxPage({
  searchParams,
}: PageProps<"/admin/inbox">) {
  let viewer;
  try {
    viewer = await requireAdminSection("inbox");
  } catch (error) {
    if (error instanceof ForbiddenError) notFound();
    throw error;
  }
  const show = (await searchParams).show === "done" ? "done" : "open";
  const items = await listInbox(viewer, show);
  const now = new Date();

  return (
    <main className="flex max-w-[1000px] flex-col gap-[18px] px-4 py-7 sm:px-8">
      <div>
        <h1 className="text-[30px] font-bold">Inbox</h1>
        <p className="mt-1 text-muted-foreground">
          Changes clients asked for from their Website page.
        </p>
      </div>
      <nav aria-label="Show" className="flex gap-1.5">
        {(["open", "done"] as const).map((option) => (
          <Link
            key={option}
            href={option === "open" ? "/admin/inbox" : "/admin/inbox?show=done"}
            aria-current={option === show ? "true" : undefined}
            className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold no-underline ${
              option === show
                ? "border-ink bg-ink text-white"
                : "border-border-strong bg-white text-ink hover:bg-bg"
            }`}
          >
            {option === "open" ? "Open" : "Done"}
          </Link>
        ))}
      </nav>
      <section className={card}>
        {items.length === 0 ? (
          <EmptyState title={show === "open" ? "All caught up" : "Nothing yet"}>
            {show === "open"
              ? "When a client asks for a change to their website, it shows here."
              : "Requests you finish are kept here."}
          </EmptyState>
        ) : (
          <ul>
            {items.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-start justify-between gap-4 border-t border-track p-5 first:border-t-0"
              >
                <div className="min-w-0 flex-[1_1_320px]">
                  <p className="text-sm text-muted-foreground">
                    <Link
                      href={`/admin/clients/${item.client.id}`}
                      className="font-semibold text-green hover:text-green-dark"
                    >
                      {item.client.name}
                    </Link>{" "}
                    · {item.requestedBy?.name ?? "Someone who has left"} ·{" "}
                    {formatAgo(item.createdAt, now)}
                  </p>
                  <p className="mt-1 break-words whitespace-pre-line">
                    {item.details}
                  </p>
                </div>
                <RequestStatusForm
                  key={item.status}
                  requestId={item.id}
                  client={item.client.name}
                  status={item.status}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
