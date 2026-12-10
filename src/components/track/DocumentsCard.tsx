import { whatsappUrl } from "@/components/start/whatsapp";
import { DOCUMENT_LABELS } from "@/lib/order-documents";
import type { TrackedOrder } from "@/server/services/order-tracker";

import { DocumentUpload } from "./DocumentUpload";

/**
 * "What we need from you" while the lawyer waits for documents; otherwise a
 * record of what arrived. Without R2 set up, documents go by WhatsApp.
 */
export function DocumentsCard({
  order,
  orderNumber,
}: {
  order: TrackedOrder;
  orderNumber: string;
}) {
  const collecting = order.status === "DOCUMENTS_NEEDED";
  if (!collecting && !order.documents.some((doc) => doc.uploaded)) return null;

  const whatsapp = whatsappUrl(
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
    `Hi Growlinkz, here are my documents for order ${orderNumber}.`,
  );

  return (
    <section
      aria-labelledby="documents-heading"
      className="rounded-[18px] border border-border bg-white p-5"
    >
      <h2 id="documents-heading" className="mb-1 text-lg font-bold">
        {collecting ? "What we need from you" : "Your documents"}
      </h2>
      <p className="mb-2.5 text-[13px] text-muted-foreground">
        {collecting && order.uploadsEnabled
          ? "Upload here, not on WhatsApp: JPG, PNG or PDF, up to 10 MB each. Only your lawyer can see them."
          : collecting
            ? "Send these to us on WhatsApp. Only your lawyer will see them."
            : "Only your lawyer can see them."}
      </p>
      <ul>
        {order.documents.map((doc) => (
          <li
            key={doc.kind}
            className="flex items-center justify-between gap-2.5 border-t border-track py-2"
          >
            <span className="text-sm">{DOCUMENT_LABELS[doc.kind]}</span>
            {doc.uploaded ? (
              <span className="text-[13px] font-bold text-green-dark">
                ✓ Uploaded
              </span>
            ) : collecting && order.uploadsEnabled ? (
              <DocumentUpload
                token={order.token}
                kind={doc.kind}
                label={DOCUMENT_LABELS[doc.kind]}
              />
            ) : (
              <span className="text-[13px] text-muted-foreground">Needed</span>
            )}
          </li>
        ))}
      </ul>
      {collecting && !order.uploadsEnabled && (
        <a
          href={whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-whatsapp px-5 font-semibold text-ink no-underline hover:opacity-90"
        >
          Send on WhatsApp
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      )}
    </section>
  );
}
