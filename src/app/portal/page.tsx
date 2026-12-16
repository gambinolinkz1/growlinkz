import Link from "next/link";
import { redirect } from "next/navigation";

import { LogoMark } from "@/components/marketing/Logo";
import { MyOrderCard } from "@/components/portal/MyOrderCard";
import { card, darkButton, outlineButton } from "@/components/portal/styles";
import { SignOut } from "@/components/shell/SignOut";
import { whatsappUrl } from "@/components/start/whatsapp";
import { listMyOrders } from "@/server/services/my-orders";
import { getPortalContext } from "@/server/services/portal";
import { getVerifiedEmails } from "@/server/services/users";

/**
 * Where everyone lands after signing in. Clients go on to their dashboard and
 * the team to admin; anyone else sees the setup orders placed with their
 * verified email.
 */
export default async function MyOrdersPage() {
  const context = await getPortalContext();
  if (!context) redirect("/sign-in");
  if (context.client) redirect("/portal/dashboard");
  if (context.isTeam) redirect("/admin");
  const orders = await listMyOrders(await getVerifiedEmails());

  return (
    <div className="mx-auto max-w-[960px] px-4 pb-12 sm:px-6">
      <header className="flex items-center justify-between gap-4 py-4">
        <Link
          href="/"
          className="flex min-h-11 items-center gap-2.5 text-ink no-underline"
        >
          <LogoMark className="size-[30px]" />
          <span className="font-heading text-xl font-bold">Growlinkz</span>
        </Link>
        <SignOut className="text-ink-2 hover:text-ink" />
      </header>
      <main className="flex flex-col gap-5 pt-4">
        <div>
          <h1 className="text-[30px] leading-tight font-bold">My orders</h1>
          <p className="mt-1 break-words text-muted-foreground">
            Orders placed with {context.user.email}.
          </p>
        </div>
        {orders.length > 0 ? (
          <ul className="flex flex-col gap-4">
            {orders.map((order) => (
              <li key={order.id}>
                <MyOrderCard order={order} />
              </li>
            ))}
          </ul>
        ) : (
          <section className={`${card} p-6`}>
            <h2 className="text-lg font-bold">No orders yet</h2>
            <p className="mt-1 text-muted-foreground">
              When you order a registration, logo or business cards with this
              email, you can follow it here. Used another email?{" "}
              <Link
                href="/start/track"
                className="font-semibold text-green underline hover:text-green-dark"
              >
                Find your order
              </Link>
              .
            </p>
          </section>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <section className={`${card} flex flex-col items-start gap-3 p-6`}>
            <h2 className="text-lg font-bold">Start a business</h2>
            <p className="text-muted-foreground">
              Check a name, register it with CAC and get a logo and business
              cards.
            </p>
            <Link href="/start" className={`${darkButton} mt-auto`}>
              Check a name
            </Link>
          </section>
          <section className={`${card} flex flex-col items-start gap-3 p-6`}>
            <h2 className="text-lg font-bold">Already trading?</h2>
            <p className="text-muted-foreground">
              We build websites, run ads and grow social pages, and show you
              where every customer came from.
            </p>
            <a
              href={whatsappUrl(
                process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
                "Hi Growlinkz, I’d like to grow my business.",
              )}
              target="_blank"
              rel="noopener noreferrer"
              className={`${outlineButton} mt-auto`}
            >
              Grow my business
              <span className="sr-only"> (opens WhatsApp in a new tab)</span>
            </a>
          </section>
        </div>
      </main>
    </div>
  );
}
