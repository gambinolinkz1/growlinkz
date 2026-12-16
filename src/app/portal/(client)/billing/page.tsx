import { EmptyState } from "@/components/portal/EmptyState";
import { MyOrderCard } from "@/components/portal/MyOrderCard";
import { PayInvoiceForm } from "@/components/portal/PayInvoiceForm";
import { InvoicePill } from "@/components/portal/Pill";
import { PortalPage } from "@/components/portal/PortalPage";
import { card, cell, headCell } from "@/components/portal/styles";
import { PLANS } from "@/components/marketing/content";
import { formatInvoiceNumber, invoiceState } from "@/lib/invoices";
import { formatLagos } from "@/lib/lagos-time";
import { formatNaira } from "@/lib/money";
import { openPortalPage } from "@/server/portal-page";
import {
  getInvoicePaymentState,
  listInvoices,
} from "@/server/services/invoices";
import { listMyOrders } from "@/server/services/my-orders";
import { getVerifiedEmails } from "@/server/services/users";

/** Back from Paystack. Only our webhook decides; this just says where it is. */
const PAYMENT_NOTES = {
  PAID: "Payment received. Thank you!",
  PENDING:
    "We’re waiting for Paystack to confirm your payment. Reload this page in a minute. Please don’t pay twice.",
  MISMATCH:
    "We received a different amount from the invoice. We’ll contact you to sort it out.",
  FAILED: "That payment didn’t go through. You can try again below.",
};

export default async function BillingPage({
  searchParams,
}: PageProps<"/portal/billing">) {
  const { client, isTeam } = await openPortalPage("billing");
  const { reference } = await searchParams;
  const [invoices, orders, payment] = await Promise.all([
    listInvoices(client.id),
    isTeam ? [] : getVerifiedEmails().then(listMyOrders),
    typeof reference === "string"
      ? getInvoicePaymentState(client.id, reference)
      : null,
  ]);
  const now = new Date();
  const due = invoices.filter(({ status }) => status === "DUE");
  const next = due.toSorted((a, b) => a.dueAt.getTime() - b.dueAt.getTime())[0];
  const plan = PLANS.find(
    ({ name }) => name.toLowerCase() === client.plan?.toLowerCase(),
  );

  return (
    <PortalPage title="Billing" intro="Your plan, invoices and orders.">
      {payment && (
        <p
          role="status"
          className={`rounded-2xl px-5 py-3.5 font-semibold ${
            payment === "PAID"
              ? "bg-green-soft text-green-dark"
              : "bg-amber-soft text-amber-text"
          }`}
        >
          {PAYMENT_NOTES[payment]}
        </p>
      )}
      <div className="flex flex-wrap items-stretch gap-4">
        <section className="min-w-0 flex-[2_1_440px] rounded-[18px] bg-ink p-6 text-on-dark">
          <p className="text-[13px] font-bold text-lime uppercase">
            Current plan
          </p>
          <p className="mt-2 flex flex-wrap items-baseline gap-x-3">
            <span className="font-heading text-[32px] font-bold text-white">
              {client.plan ?? "No plan yet"}
            </span>
            {client.feeKobo > 0 && (
              <span>
                <strong className="font-heading text-2xl text-white">
                  {formatNaira(client.feeKobo)}
                </strong>{" "}
                /month
              </span>
            )}
          </p>
          {plan && (
            <ul className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2">
              {plan.features.map((feature) => (
                <li key={feature} className="flex gap-2 text-sm">
                  <span aria-hidden="true" className="text-lime">
                    ✓
                  </span>
                  {feature}
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className={`${card} min-w-0 flex-[1_1_280px] p-5`}>
          <h2 className="font-sans text-[13px] font-normal tracking-normal text-muted-foreground">
            Next payment
          </h2>
          {next ? (
            <>
              <p className="font-heading text-[28px] font-bold">
                {formatNaira(next.amountKobo)}
              </p>
              <p className="mb-3 text-sm">
                {invoiceState(next, now) === "OVERDUE" ? "Was due" : "Due"}{" "}
                {formatLagos(next.dueAt, "date")} · {next.item}
              </p>
              {!isTeam && (
                <PayInvoiceForm
                  clientId={client.id}
                  invoiceId={next.id}
                  label={formatInvoiceNumber(next.number)}
                />
              )}
            </>
          ) : (
            <>
              <p className="font-heading text-[28px] font-bold">
                Nothing to pay
              </p>
              <p className="text-sm text-muted-foreground">
                Your next invoice will show here. Pay by card or bank transfer
                with Paystack.
              </p>
            </>
          )}
        </section>
      </div>
      <p className="rounded-2xl border border-amber/50 bg-amber-soft px-5 py-3.5 text-sm text-amber-text">
        <strong>Ad spend is separate.</strong> You pay Meta and Google directly
        from your own ad accounts.
      </p>
      <section className={`${card} overflow-hidden`}>
        <h2 className="px-5 py-4 text-[19px] font-bold">Invoices</h2>
        {invoices.length === 0 ? (
          <EmptyState title="No invoices yet">
            Each invoice will be listed here, with a button to pay it.
          </EmptyState>
        ) : (
          <div
            className="relative overflow-x-auto"
            role="region"
            aria-label="Invoices"
            tabIndex={0}
          >
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-bg">
                <tr>
                  {["Invoice", "Due", "Item", "Amount", "Status"].map((h) => (
                    <th key={h} scope="col" className={headCell}>
                      {h}
                    </th>
                  ))}
                  <th scope="col" className={headCell}>
                    <span className="sr-only">Pay</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((invoice) => {
                  const number = formatInvoiceNumber(invoice.number);
                  return (
                    <tr key={invoice.id} className="border-t border-track">
                      <td className={`${cell} font-semibold whitespace-nowrap`}>
                        {number}
                      </td>
                      <td className={`${cell} whitespace-nowrap`}>
                        {formatLagos(invoice.dueAt, "date")}
                      </td>
                      <td className={`${cell} break-words`}>{invoice.item}</td>
                      <td className={cell}>
                        {formatNaira(invoice.amountKobo)}
                      </td>
                      <td className={cell}>
                        <InvoicePill state={invoiceState(invoice, now)} />
                      </td>
                      <td className={cell}>
                        {invoice.status === "DUE" &&
                          !isTeam &&
                          invoice.id !== next?.id && (
                            <PayInvoiceForm
                              clientId={client.id}
                              invoiceId={invoice.id}
                              label={number}
                            />
                          )}
                        {invoice.paidAt &&
                          `Paid ${formatLagos(invoice.paidAt, "date")}`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {orders.length > 0 && (
        <section id="orders" aria-labelledby="orders-heading">
          <h2 id="orders-heading" className="mb-3 text-[19px] font-bold">
            Your business setup orders
          </h2>
          <ul className="flex flex-col gap-4">
            {orders.map((order) => (
              <li key={order.id}>
                <MyOrderCard order={order} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </PortalPage>
  );
}
