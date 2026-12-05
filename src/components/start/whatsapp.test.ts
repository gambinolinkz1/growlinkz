import { describe, expect, it } from "vitest";

import { registerMessage, whatsappRegisterUrl } from "./whatsapp";

const request = {
  first: "Crestgate Homes Limited",
  backup: "Lekkivue Properties Limited",
  type: "LTD" as const,
};

describe("whatsappRegisterUrl", () => {
  it("names both choices and the business type", () => {
    expect(registerMessage(request)).toBe(
      [
        "Hi Growlinkz, I'd like to register my business.",
        "First choice: Crestgate Homes Limited",
        "Backup name: Lekkivue Properties Limited",
        "Business type: Private limited company (Ltd)",
      ].join("\n"),
    );
  });

  it("links to the number, digits only, with the message encoded", () => {
    const url = new URL(whatsappRegisterUrl("+234 801-234-5678", request));
    expect(url.origin).toBe("https://wa.me");
    expect(url.pathname).toBe("/2348012345678");
    expect(url.searchParams.get("text")).toBe(registerMessage(request));
  });

  it("still opens WhatsApp when no number is set", () => {
    expect(whatsappRegisterUrl(undefined, request)).toMatch(
      /^https:\/\/wa\.me\/\?text=Hi%20Growlinkz/,
    );
  });
});
