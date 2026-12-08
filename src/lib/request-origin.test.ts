import { expect, it } from "vitest";

import { requestOrigin } from "./request-origin";

it("uses the forwarded address, not a rewritten Origin", () => {
  const headers = new Headers({
    origin: "http://localhost:3000",
    host: "localhost:3000",
    "x-forwarded-host": "demo-3000.app.github.dev",
    "x-forwarded-proto": "https,http",
  });
  expect(requestOrigin(headers)).toBe("https://demo-3000.app.github.dev");
});

it("falls back to the host, then to nothing", () => {
  expect(
    requestOrigin(
      new Headers({ host: "localhost:3100", "x-forwarded-proto": "http" }),
    ),
  ).toBe("http://localhost:3100");
  expect(requestOrigin(new Headers())).toBeNull();
});
