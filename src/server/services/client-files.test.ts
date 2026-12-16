import { beforeEach, describe, expect, it, vi } from "vitest";

const objects = vi.hoisted(() => ({
  headObject: vi.fn(),
  readObjectStart: vi.fn(),
  deleteObject: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/db", () => ({ db: {} }));
vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));
vi.mock("@/server/integrations/r2/objects", () => objects);

import { checkClientUpload, startClientUpload } from "./client-files";

const PDF = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]);
const name = "0a51c6a6-0a51-4c5e-9b1e-0a51c6a64b0c.pdf";
const check = (fileKey: string) =>
  checkClientUpload({ clientId: "client_a", kind: "report", fileKey });

beforeEach(() => {
  vi.resetAllMocks();
  for (const key of ["ACCOUNT_ID", "ACCESS_KEY_ID", "SECRET_ACCESS_KEY"]) {
    vi.stubEnv(`R2_${key}`, "x");
  }
  vi.stubEnv("R2_BUCKET", "private");
  objects.headObject.mockResolvedValue({ sizeBytes: 1000 });
  objects.readObjectStart.mockResolvedValue(PDF);
  return () => vi.unstubAllEnvs();
});

describe("client uploads", () => {
  it("makes a key inside the client's folder", async () => {
    const { fileKey } = await startClientUpload({
      clientId: "client_a",
      kind: "report",
      contentType: "application/pdf",
      sizeBytes: 1000,
    });
    expect(fileKey).toMatch(/^clients\/client_a\/report\/[\da-f-]{36}\.pdf$/);
    await expect(check(fileKey)).resolves.toBeUndefined();
  });

  it.each([
    ["report", "image/png", 1000],
    ["screenshot", "application/pdf", 1000],
    ["screenshot", "image/svg+xml", 1000],
    ["report", "application/pdf", 11 * 1024 * 1024],
  ] as const)(
    "refuses a %s of %s, %i bytes",
    async (kind, contentType, size) => {
      await expect(
        startClientUpload({
          clientId: "client_a",
          kind,
          contentType,
          sizeBytes: size,
        }),
      ).rejects.toThrow("Please choose");
    },
  );

  it.each([
    `clients/client_b/report/${name}`,
    `clients/client_a/screenshot/${name}`,
    `clients/client_a/report/../../client_b/report/${name}`,
    `orders/o1/${name}`,
  ])("refuses a key that isn't this client's report: %s", async (key) => {
    await expect(check(key)).rejects.toThrow("choose the file again");
    expect(objects.headObject).not.toHaveBeenCalled();
  });

  it("deletes a file that isn't what it says", async () => {
    objects.readObjectStart.mockResolvedValue(new Uint8Array(8));
    const key = `clients/client_a/report/${name}`;
    await expect(check(key)).rejects.toThrow("PDF under 10 MB");
    expect(objects.deleteObject).toHaveBeenCalledWith(expect.anything(), key);
  });
});
