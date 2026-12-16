import type { Metadata } from "next";

import { LogoMark } from "@/components/marketing/Logo";

export const metadata: Metadata = {
  title: "Invoice payment",
  robots: { index: false },
};

/**
 * Where Paystack sends someone who opened a payment link, paid or cancelled.
 * They may not have an account, so it shows nothing about the invoice.
 */
export default function InvoiceThanksPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[520px] flex-col items-center justify-center gap-4 px-6 text-center">
      <LogoMark className="size-12" />
      <h1 className="text-[30px] leading-tight font-bold">
        Back from Paystack
      </h1>
      <p className="text-muted-foreground">
        If you paid, Paystack emails you a receipt and we mark your invoice as
        paid once they confirm it. If you didn’t finish, open the payment link
        again when you’re ready.
      </p>
    </main>
  );
}
