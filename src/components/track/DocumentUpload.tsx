"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type ChangeEvent } from "react";

import {
  finishDocumentUpload,
  startDocumentUpload,
} from "@/app/_actions/track-order";
import type { OrderDocumentKind } from "@/generated/prisma/client";
import {
  isUploadType,
  MAX_UPLOAD_BYTES,
  UPLOAD_TYPES,
} from "@/lib/order-documents";

const ACCEPT = Object.keys(UPLOAD_TYPES).join(",");
const BAD_FILE = "Please pick a JPG, PNG or PDF under 10 MB.";

type State =
  | { step: "idle" }
  | { step: "uploading" }
  | { step: "done" }
  | { step: "error"; message: string };

/** Sends the file straight to our private storage, never through WhatsApp. */
export function DocumentUpload({
  token,
  kind,
  label,
}: {
  token: string;
  kind: OrderDocumentKind;
  label: string;
}) {
  const router = useRouter();
  const inputId = useId();
  const [state, setState] = useState<State>({ step: "idle" });

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (
      !isUploadType(file.type) ||
      file.size < 1 ||
      file.size > MAX_UPLOAD_BYTES
    ) {
      setState({ step: "error", message: BAD_FILE });
      return;
    }
    setState({ step: "uploading" });
    const started = await startDocumentUpload({
      token,
      kind,
      contentType: file.type,
      sizeBytes: file.size,
    });
    if (!started.ok) {
      setState({ step: "error", message: started.message });
      return;
    }
    try {
      const response = await fetch(started.data.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!response.ok) throw new Error(`Upload ${response.status}`);
    } catch {
      setState({
        step: "error",
        message:
          "The upload didn’t finish. Check your connection and try again.",
      });
      return;
    }
    const finished = await finishDocumentUpload({
      token,
      documentId: started.data.documentId,
    });
    if (!finished.ok) {
      setState({ step: "error", message: finished.message });
      return;
    }
    setState({ step: "done" });
    router.refresh();
  }

  if (state.step === "done") {
    return (
      <span role="status" className="text-[13px] font-bold text-green-dark">
        ✓ Uploaded
      </span>
    );
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <label
        htmlFor={inputId}
        className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-border-strong bg-white px-3.5 text-[13px] font-semibold text-ink focus-within:outline-2 focus-within:outline-green hover:bg-bg has-disabled:cursor-wait has-disabled:opacity-70"
      >
        {state.step === "uploading" ? "Uploading…" : "Upload"}
        <span className="sr-only"> {label}</span>
        <input
          id={inputId}
          type="file"
          accept={ACCEPT}
          onChange={upload}
          disabled={state.step === "uploading"}
          className="sr-only"
        />
      </label>
      <span
        role="status"
        className="max-w-56 text-right text-xs text-red-text empty:hidden"
      >
        {state.step === "error" ? state.message : ""}
      </span>
    </div>
  );
}
