import { describe, expect, it, vi } from "vitest";

import { lookupDomain } from ".";

const reply = (status: number, type = "application/rdap+json") =>
  vi.fn<typeof fetch>(
    async () =>
      new Response(status === 404 ? null : "{}", {
        status,
        headers: { "content-type": type },
      }),
  );

describe("lookupDomain", () => {
  it("asks the right registry for .com and .com.ng", async () => {
    const fetchImpl = reply(200);
    await lookupDomain("crestgate.com", fetchImpl);
    await lookupDomain("crestgate.com.ng", fetchImpl);
    expect(fetchImpl.mock.calls.map(([url]) => url)).toEqual([
      "https://rdap.verisign.com/com/v1/domain/crestgate.com",
      "https://rdap.nic.net.ng/domain/crestgate.com.ng",
    ]);
  });

  it("maps 200 to registered and an RDAP 404 to unregistered", async () => {
    expect(await lookupDomain("a.com", reply(200))).toBe("registered");
    expect(await lookupDomain("a.com", reply(404))).toBe("unregistered");
  });

  it("is unknown for errors and for a proxy's HTML pages", async () => {
    expect(await lookupDomain("a.com", reply(429))).toBe("unknown");
    expect(await lookupDomain("a.com.ng", reply(502, "text/html"))).toBe(
      "unknown",
    );
    expect(await lookupDomain("a.com.ng", reply(404, "text/html"))).toBe(
      "unknown",
    );
  });

  it("is unknown when the registry is too slow", async () => {
    const hang = vi.fn<typeof fetch>(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () =>
            reject(init.signal?.reason),
          );
        }),
    );
    expect(await lookupDomain("a.com", hang, 20)).toBe("unknown");
  });

  it("is unknown for an ending we have no registry for", async () => {
    const fetchImpl = reply(404);
    expect(await lookupDomain("a.shop", fetchImpl)).toBe("unknown");
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
