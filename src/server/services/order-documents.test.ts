import { beforeEach, describe, expect, it, vi } from "vitest";

const { db, r2 } = vi.hoisted(() => ({
  db: {
    order: { findUnique: vi.fn() },
    orderDocument: {
      create: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    auditLog: { create: vi.fn() },
    rateLimitEvent: { count: vi.fn(), create: vi.fn() },
  },
  r2: {
    headObject: vi.fn(),
    readObjectStart: vi.fn(),
    deleteObject: vi.fn(),
  },
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/db", () => ({ db }));
vi.mock("@/server/integrations/r2/objects", () => r2);

import {
  confirmDocumentUpload,
  DOCUMENT_VIEW_DENIED,
  DOCUMENT_VIEWED,
  openOrderDocument,
  requestDocumentUpload,
} from "./order-documents";

const token = "a".repeat(64);
const ids = { orderId: "order_1", documentId: "doc_1" };
const storedDoc = {
  id: "doc_1",
  kind: "GOVERNMENT_ID",
  fileKey: "orders/order_1/doc_1.pdf",
  contentType: "application/pdf",
  order: { id: "order_1", number: 12, assignedLawyerId: "law_1" },
};
const pdfStart = new TextEncoder().encode("%PDF-1.7");

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("R2_ACCOUNT_ID", "acc");
  vi.stubEnv("R2_ACCESS_KEY_ID", "key");
  vi.stubEnv("R2_SECRET_ACCESS_KEY", "secret");
  vi.stubEnv("R2_BUCKET", "docs");
  vi.stubEnv("IP_HASH_SECRET", "test-secret");
  db.rateLimitEvent.count.mockResolvedValue(0);
  db.orderDocument.findFirst.mockResolvedValue(storedDoc);
  db.order.findUnique.mockResolvedValue({
    id: "order_1",
    status: "DOCUMENTS_NEEDED",
    businessType: "BUSINESS_NAME",
    items: [{ key: "CAC_BUSINESS_NAME", label: "CAC", priceKobo: 1 }],
  });
  return () => vi.unstubAllEnvs();
});

describe("openOrderDocument", () => {
  it("gives the OWNER a 5-minute link and logs the view first", async () => {
    const url = new URL(
      await openOrderDocument({ id: "owner_1", agencyRole: "OWNER" }, ids),
    );
    expect(url.searchParams.get("X-Amz-Expires")).toBe("300");
    expect(url.pathname).toBe("/docs/orders/order_1/doc_1.pdf");
    expect(db.auditLog.create).toHaveBeenCalledWith({
      data: {
        actorUserId: "owner_1",
        action: DOCUMENT_VIEWED,
        detail: {
          orderId: "order_1",
          documentId: "doc_1",
          kind: "GOVERNMENT_ID",
        },
      },
    });
  });

  it("lets the assigned lawyer view, logged", async () => {
    await openOrderDocument({ id: "law_1", agencyRole: "LAWYER" }, ids);
    expect(db.auditLog.create.mock.calls[0][0].data.action).toBe(
      DOCUMENT_VIEWED,
    );
  });

  it("refuses any other lawyer or role, logs the attempt, makes no link", async () => {
    for (const viewer of [
      { id: "law_2", agencyRole: "LAWYER" as const },
      { id: "m_1", agencyRole: "MANAGER" as const },
      { id: "d_1", agencyRole: "DESIGNER" as const },
    ]) {
      await expect(openOrderDocument(viewer, ids)).rejects.toMatchObject({
        name: "ForbiddenError",
      });
    }
    expect(
      db.auditLog.create.mock.calls.map(([arg]) => arg.data.action),
    ).toEqual([
      DOCUMENT_VIEW_DENIED,
      DOCUMENT_VIEW_DENIED,
      DOCUMENT_VIEW_DENIED,
    ]);
  });

  it("only looks for the document inside the order in the URL", async () => {
    db.orderDocument.findFirst.mockResolvedValue(null);
    await expect(
      openOrderDocument({ id: "owner_1", agencyRole: "OWNER" }, ids),
    ).rejects.toMatchObject({ name: "NotFoundError" });
    expect(db.orderDocument.findFirst.mock.calls[0][0].where).toEqual({
      id: "doc_1",
      orderId: "order_1",
      status: "UPLOADED",
    });
  });
});

describe("requestDocumentUpload", () => {
  const input = {
    token,
    kind: "GOVERNMENT_ID" as const,
    contentType: "application/pdf" as const,
    sizeBytes: 200_000,
  };
  const context = { ip: "10.0.0.1" };

  it("saves a pending row and returns a PUT bound to the file type", async () => {
    const { documentId, uploadUrl } = await requestDocumentUpload(
      input,
      context,
    );
    const { data } = db.orderDocument.create.mock.calls[0][0];
    expect(data).toMatchObject({
      id: documentId,
      orderId: "order_1",
      kind: "GOVERNMENT_ID",
      fileKey: `orders/order_1/${documentId}.pdf`,
    });
    const url = new URL(uploadUrl);
    expect(url.searchParams.get("X-Amz-SignedHeaders")).toBe(
      "content-type;host",
    );
  });

  it("is off when R2 isn't set up", async () => {
    vi.stubEnv("R2_BUCKET", "");
    await expect(requestDocumentUpload(input, context)).rejects.toMatchObject({
      name: "ServiceUnavailableError",
    });
    expect(db.orderDocument.create).not.toHaveBeenCalled();
  });

  it("refuses when documents aren't wanted, or not this one, or too big", async () => {
    db.order.findUnique.mockResolvedValueOnce({
      id: "order_1",
      status: "NAME_FILED",
      businessType: "BUSINESS_NAME",
      items: [],
    });
    await expect(requestDocumentUpload(input, context)).rejects.toThrow(
      "not collecting",
    );
    await expect(
      requestDocumentUpload({ ...input, kind: "PROOF_OF_ADDRESS" }, context),
    ).rejects.toThrow("doesn’t need");
    await expect(
      requestDocumentUpload(
        { ...input, sizeBytes: 10 * 1024 * 1024 + 1 },
        context,
      ),
    ).rejects.toThrow("under 10 MB");
    expect(db.orderDocument.create).not.toHaveBeenCalled();
  });

  it("is not found for a wrong token", async () => {
    db.order.findUnique.mockResolvedValueOnce(null);
    await expect(requestDocumentUpload(input, context)).rejects.toMatchObject({
      name: "NotFoundError",
    });
  });
});

describe("confirmDocumentUpload", () => {
  it("marks a real PDF as uploaded", async () => {
    r2.headObject.mockResolvedValue({
      sizeBytes: 1000,
      contentType: "application/pdf",
    });
    r2.readObjectStart.mockResolvedValue(pdfStart);
    await expect(
      confirmDocumentUpload({ token, documentId: "doc_1" }),
    ).resolves.toEqual({ kind: "GOVERNMENT_ID" });
    expect(db.orderDocument.update.mock.calls[0][0].data).toMatchObject({
      status: "UPLOADED",
      sizeBytes: 1000,
    });
  });

  it("deletes a file that isn't what it claimed, or is too big", async () => {
    r2.headObject.mockResolvedValue({
      sizeBytes: 1000,
      contentType: "application/pdf",
    });
    r2.readObjectStart.mockResolvedValue(new TextEncoder().encode("<html>"));
    await expect(
      confirmDocumentUpload({ token, documentId: "doc_1" }),
    ).rejects.toThrow("JPG, PNG or PDF");
    r2.headObject.mockResolvedValue({
      sizeBytes: 11 * 1024 * 1024,
      contentType: "application/pdf",
    });
    await expect(
      confirmDocumentUpload({ token, documentId: "doc_1" }),
    ).rejects.toThrow("under 10 MB");
    expect(r2.deleteObject).toHaveBeenCalledTimes(2);
    expect(db.orderDocument.delete).toHaveBeenCalledTimes(2);
    expect(db.orderDocument.update).not.toHaveBeenCalled();
  });
});
