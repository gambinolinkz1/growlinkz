import { describe, expect, it, vi } from "vitest";

import { r2Config } from "./config";
import { headObject, putObject, readObjectStart } from "./objects";
import { presignObject, signUrl } from "./presign";

const config = {
  accountId: "acc123",
  accessKeyId: "AKIDEXAMPLE",
  secretAccessKey: "secret",
  bucket: "growlinkz-docs",
};

describe("r2Config", () => {
  it("is null unless every setting is there", () => {
    expect(r2Config({})).toBeNull();
    expect(
      r2Config({
        R2_ACCOUNT_ID: "a",
        R2_ACCESS_KEY_ID: "b",
        R2_SECRET_ACCESS_KEY: " ",
        R2_BUCKET: "d",
      }),
    ).toBeNull();
    expect(
      r2Config({
        R2_ACCOUNT_ID: "a",
        R2_ACCESS_KEY_ID: "b",
        R2_SECRET_ACCESS_KEY: "c",
        R2_BUCKET: "d",
      }),
    ).toEqual({
      accountId: "a",
      accessKeyId: "b",
      secretAccessKey: "c",
      bucket: "d",
    });
  });
});

describe("signUrl", () => {
  it("matches AWS's published presigned URL example", async () => {
    // "Example: Presigned URL" in AWS's SigV4 query-string auth docs.
    const url = await signUrl({
      url: "https://examplebucket.s3.amazonaws.com/test.txt",
      method: "GET",
      credentials: {
        accessKeyId: "AKIAIOSFODNN7EXAMPLE",
        secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
      },
      region: "us-east-1",
      expiresSeconds: 86400,
      datetime: "20130524T000000Z",
    });
    expect(new URL(url).searchParams.get("X-Amz-Signature")).toBe(
      "aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404",
    );
  });
});

describe("presignObject", () => {
  it("signs a 5-minute GET on the private bucket", async () => {
    const url = new URL(
      await presignObject(config, "orders/o1/d1.pdf", {
        method: "GET",
        expiresSeconds: 300,
      }),
    );
    expect(url.origin).toBe("https://acc123.r2.cloudflarestorage.com");
    expect(url.pathname).toBe("/growlinkz-docs/orders/o1/d1.pdf");
    expect(url.searchParams.get("X-Amz-Expires")).toBe("300");
    expect(url.searchParams.get("X-Amz-Credential")).toMatch(
      /^AKIDEXAMPLE\/\d{8}\/auto\/s3\/aws4_request$/,
    );
  });

  it("binds a PUT to its content type", async () => {
    const url = new URL(
      await presignObject(config, "orders/o1/d1.png", {
        method: "PUT",
        expiresSeconds: 600,
        headers: { "Content-Type": "image/png" },
      }),
    );
    expect(url.searchParams.get("X-Amz-SignedHeaders")).toBe(
      "content-type;host",
    );
  });
});

describe("objects", () => {
  it("reads size and type, and null for a missing object", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(null, {
          status: 200,
          headers: { "content-length": "1234", "content-type": "image/png" },
        }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 404 }));
    await expect(headObject(config, "k", fetchImpl)).resolves.toEqual({
      sizeBytes: 1234,
      contentType: "image/png",
    });
    await expect(headObject(config, "k", fetchImpl)).resolves.toBeNull();
    const request = fetchImpl.mock.calls[0][0] as Request;
    expect(request.method).toBe("HEAD");
    expect(request.headers.get("authorization")).toMatch(/^AWS4-HMAC-SHA256/);
  });

  it("retries a 5xx once, then gives up with an IntegrationError", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 503 }));
    await expect(headObject(config, "k", fetchImpl)).rejects.toMatchObject({
      name: "IntegrationError",
      status: 503,
    });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("stores a file with its type, and fails loudly if refused", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
      .mockResolvedValueOnce(new Response(null, { status: 403 }));
    const file = {
      body: new Uint8Array([1, 2, 3]),
      contentType: "image/png",
    };
    await putObject(config, "orders/o1/logo/v1/a.png", file, fetchImpl);
    const request = fetchImpl.mock.calls[0][0] as Request;
    expect(request.method).toBe("PUT");
    expect(request.headers.get("content-type")).toBe("image/png");
    expect(new Uint8Array(await request.arrayBuffer())).toEqual(file.body);
    await expect(
      putObject(config, "orders/o1/logo/v1/a.png", file, fetchImpl),
    ).rejects.toMatchObject({ name: "IntegrationError" });
  });

  it("asks for just the first bytes", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 1, 2]), {
        status: 206,
      }),
    );
    const bytes = await readObjectStart(config, "k", 8, fetchImpl);
    expect([...bytes.slice(0, 4)]).toEqual([0x25, 0x50, 0x44, 0x46]);
    expect((fetchImpl.mock.calls[0][0] as Request).headers.get("range")).toBe(
      "bytes=0-7",
    );
  });
});
