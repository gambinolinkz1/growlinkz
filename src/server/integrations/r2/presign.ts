import { AwsV4Signer } from "aws4fetch";

import { objectUrl, type R2Config } from "./config";

type Credentials = { accessKeyId: string; secretAccessKey: string };

/**
 * A SigV4 query-signed URL. Every header given is signed (allHeaders), so a
 * PUT signed with a Content-Type only accepts that type.
 */
export async function signUrl(options: {
  url: string;
  method: "GET" | "PUT";
  credentials: Credentials;
  region: string;
  expiresSeconds: number;
  headers?: Record<string, string>;
  /** "20130524T000000Z"; defaults to now. */
  datetime?: string;
}) {
  const url = new URL(options.url);
  url.searchParams.set("X-Amz-Expires", String(options.expiresSeconds));
  const signer = new AwsV4Signer({
    url: url.href,
    method: options.method,
    headers: options.headers,
    ...options.credentials,
    service: "s3",
    region: options.region,
    datetime: options.datetime,
    signQuery: true,
    allHeaders: true,
  });
  const signed = await signer.sign();
  return signed.url.href;
}

/** R2 wants region "auto". */
export function presignObject(
  config: R2Config,
  key: string,
  options: {
    method: "GET" | "PUT";
    expiresSeconds: number;
    headers?: Record<string, string>;
    /** Extra query, e.g. response-content-disposition for downloads. */
    query?: Record<string, string>;
  },
) {
  const url = new URL(objectUrl(config, key));
  for (const [name, value] of Object.entries(options.query ?? {})) {
    url.searchParams.set(name, value);
  }
  return signUrl({
    url: url.href,
    method: options.method,
    credentials: config,
    region: "auto",
    expiresSeconds: options.expiresSeconds,
    headers: options.headers,
  });
}
