import type {
  BusinessType,
  OrderDocumentKind,
} from "@/generated/prisma/client";
import { hasRegistration } from "@/lib/service-catalog";

export const DOCUMENT_LABELS: Record<OrderDocumentKind, string> = {
  GOVERNMENT_ID: "Government ID (NIN slip or passport)",
  PASSPORT_PHOTO: "Passport photograph",
  SIGNATURE: "Signature (photo on white paper)",
  PROOF_OF_ADDRESS: "Proof of business address",
};

export const DOCUMENT_KINDS = Object.keys(
  DOCUMENT_LABELS,
) as OrderDocumentKind[];

/**
 * What the lawyer needs for an order. Placeholder until the lawyer confirms:
 * every registration needs ID, photo and signature; a company or a SCUML
 * filing also needs proof of address. A branding-only order needs nothing.
 */
export function requiredDocuments(
  businessType: BusinessType | null,
  serviceKeys: readonly string[],
): OrderDocumentKind[] {
  if (!hasRegistration(serviceKeys.map((key) => ({ key })))) return [];
  const needsAddress =
    businessType !== "BUSINESS_NAME" || serviceKeys.includes("SCUML");
  return needsAddress
    ? DOCUMENT_KINDS
    : DOCUMENT_KINDS.filter((kind) => kind !== "PROOF_OF_ADDRESS");
}

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

/** Allowed upload types and the extension we store them under. */
export const UPLOAD_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "application/pdf": "pdf",
} as const;
export type UploadType = keyof typeof UPLOAD_TYPES;

export function isUploadType(value: string): value is UploadType {
  return Object.hasOwn(UPLOAD_TYPES, value);
}

const SIGNATURES: [UploadType, number[]][] = [
  ["image/jpeg", [0xff, 0xd8, 0xff]],
  ["image/png", [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
  ["application/pdf", [0x25, 0x50, 0x44, 0x46, 0x2d]],
];

/** The type a file's first bytes show, whatever its name or header claim. */
export function sniffUploadType(bytes: Uint8Array): UploadType | null {
  const match = SIGNATURES.find(([, signature]) =>
    signature.every((byte, i) => bytes[i] === byte),
  );
  return match ? match[0] : null;
}
