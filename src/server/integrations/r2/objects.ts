import { AwsClient } from "aws4fetch";

import { IntegrationError } from "@/server/errors";

import { objectUrl, type R2Config } from "./config";

const TIMEOUT_MS = 10_000;
const MAX_ATTEMPTS = 2;

/** One signed request with a timeout, retried once on 429/5xx or a drop. */
async function r2Fetch(
  config: R2Config,
  key: string,
  init: {
    method: "HEAD" | "GET" | "PUT" | "DELETE";
    headers?: Record<string, string>;
    body?: Uint8Array<ArrayBuffer>;
  },
  fetchImpl: typeof fetch = fetch,
) {
  const client = new AwsClient({
    accessKeyId: config.accessKeyId,
    secretAccessKey: config.secretAccessKey,
    service: "s3",
    region: "auto",
    retries: 0,
  });
  let lastError: IntegrationError | undefined;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    let response: Response;
    try {
      const request = await client.sign(objectUrl(config, key), init);
      response = await fetchImpl(request, {
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (error) {
      lastError = new IntegrationError(
        "r2",
        `Request failed: ${error instanceof Error ? error.name : "unknown"}`,
      );
      continue;
    }
    if (response.status !== 429 && response.status < 500) return response;
    lastError = new IntegrationError(
      "r2",
      `R2 responded ${response.status}`,
      response.status,
    );
  }
  throw lastError ?? new IntegrationError("r2", "Unknown error");
}

/** Size and type of a stored object, or null if it isn't there. */
export async function headObject(
  config: R2Config,
  key: string,
  fetchImpl?: typeof fetch,
) {
  const response = await r2Fetch(config, key, { method: "HEAD" }, fetchImpl);
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new IntegrationError(
      "r2",
      `HEAD ${response.status}`,
      response.status,
    );
  }
  return {
    sizeBytes: Number(response.headers.get("content-length") ?? NaN),
    contentType: response.headers.get("content-type") ?? "",
  };
}

/** The first `length` bytes, to check what the file really is. */
export async function readObjectStart(
  config: R2Config,
  key: string,
  length: number,
  fetchImpl?: typeof fetch,
) {
  const response = await r2Fetch(
    config,
    key,
    { method: "GET", headers: { Range: `bytes=0-${length - 1}` } },
    fetchImpl,
  );
  if (!response.ok) {
    throw new IntegrationError("r2", `GET ${response.status}`, response.status);
  }
  return new Uint8Array(await response.arrayBuffer()).slice(0, length);
}

/** Stores a file we made. Safe to repeat: the same key is overwritten. */
export async function putObject(
  config: R2Config,
  key: string,
  file: { body: Uint8Array<ArrayBuffer>; contentType: string },
  fetchImpl?: typeof fetch,
) {
  const response = await r2Fetch(
    config,
    key,
    {
      method: "PUT",
      headers: { "Content-Type": file.contentType },
      body: file.body,
    },
    fetchImpl,
  );
  if (!response.ok) {
    throw new IntegrationError("r2", `PUT ${response.status}`, response.status);
  }
}

export async function deleteObject(
  config: R2Config,
  key: string,
  fetchImpl?: typeof fetch,
) {
  const response = await r2Fetch(config, key, { method: "DELETE" }, fetchImpl);
  if (!response.ok && response.status !== 404) {
    throw new IntegrationError(
      "r2",
      `DELETE ${response.status}`,
      response.status,
    );
  }
}
