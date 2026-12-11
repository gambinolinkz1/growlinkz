import { acceptedVersions, joinVersions, termsFor } from "@/config/order-terms";
import { ValidationError } from "@/server/errors";

/**
 * The versions to store for these items. Refuses unless the customer accepted
 * the current terms for every one of them, so a page opened before the terms
 * changed has to be read again.
 */
export function requireAcceptedTerms(
  items: readonly { key: string }[],
  accepted: readonly string[],
) {
  if (accepted.length === 0) {
    throw new ValidationError("Please accept the terms to continue.");
  }
  const versions = acceptedVersions(termsFor(items), accepted);
  if (versions.length === 0) {
    throw new ValidationError(
      "Our terms just changed. Please read and accept them, then pay.",
    );
  }
  return joinVersions(...versions);
}
