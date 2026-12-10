import { formatLagos } from "@/lib/lagos-time";
import { DOCUMENT_LABELS } from "@/lib/order-documents";
import type { AdminOrder } from "@/server/services/order-admin";

import { Card } from "./Card";

/** Links go through our route, which checks access and logs every view. */
export function DocumentsList({ order }: { order: AdminOrder }) {
  return (
    <Card title="Documents">
      <ul className="text-sm">
        {order.requiredDocuments.map((kind) => {
          const docs = order.documents.filter((doc) => doc.kind === kind);
          return (
            <li
              key={kind}
              className="border-t border-track py-2 first:border-t-0"
            >
              <span className="font-semibold">{DOCUMENT_LABELS[kind]}</span>
              {docs.length === 0 ? (
                <span className="block text-muted-foreground">
                  Not uploaded
                </span>
              ) : (
                <ul>
                  {docs.map((doc, index) => (
                    <li
                      key={doc.id}
                      className="flex flex-wrap items-center gap-x-3"
                    >
                      {order.canViewDocuments ? (
                        <a
                          href={`/admin/orders/${order.id}/documents/${doc.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-11 items-center font-semibold text-green hover:text-green-dark"
                        >
                          {index === 0 ? "Open" : "Open earlier upload"}
                          <span className="sr-only">
                            {" "}
                            {DOCUMENT_LABELS[kind]} (opens in a new tab)
                          </span>
                        </a>
                      ) : (
                        <span className="text-muted-foreground">Uploaded</span>
                      )}
                      <span className="text-xs text-muted-foreground">
                        {doc.uploadedAt && formatLagos(doc.uploadedAt)} ·{" "}
                        {Math.max(1, Math.round(doc.sizeBytes / 1024))} KB
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-xs text-muted-foreground">
        {order.canViewDocuments
          ? "Each link works for 5 minutes. Every view is logged."
          : "Only the assigned lawyer and the owner can open documents."}
      </p>
    </Card>
  );
}
