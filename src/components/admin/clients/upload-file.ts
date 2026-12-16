import { startUpload } from "@/app/_actions/client-admin";

/**
 * Sends a file straight to private storage and returns its key, which the
 * form then saves (the server checks the file again). Throws a message the
 * person can act on.
 */
export async function uploadFile(
  clientId: string,
  kind: "screenshot" | "report",
  file: File,
) {
  const started = await startUpload({
    clientId,
    kind,
    contentType: file.type,
    sizeBytes: file.size,
  });
  if (!started.upload) throw new Error(started.message);
  const response = await fetch(started.upload.uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": file.type },
    body: file,
  }).catch(() => null);
  if (!response?.ok) {
    throw new Error(
      "The upload didn’t finish. Check your connection and try again.",
    );
  }
  return started.upload.fileKey;
}

/** A file input's file, or null when nothing was chosen. */
export function chosenFile(form: FormData, name: string) {
  const file = form.get(name);
  return file instanceof File && file.size > 0 ? file : null;
}
