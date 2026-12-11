import { describe, expect, it } from "vitest";

import {
  CARD_SIZES,
  CARD_TEMPLATES,
  cardConfigSchema,
  type CardConfig,
} from "./config";
import { formatPhone, normalizeInstagram, normalizeWebsite } from "./contact";
import { BLEED } from "./layout";
import { composeCard } from "./templates";
import { testCard } from "./test-config";
import { buildVcard } from "./vcard";

describe("contact details", () => {
  it("shows phones one way, however they were typed", () => {
    for (const raw of ["08031234567", "+234 803 123 4567", "234-803-123-4567"])
      expect(formatPhone(raw)).toBe("+234 803 123 4567");
  });

  it.each([
    ["https://www.Crestgate.com.ng/", "www.crestgate.com.ng"],
    ["crestgate.com.ng/about?x=1", "crestgate.com.ng/about?x=1"],
    ["javascript:alert(1)", null],
    ["ftp://crestgate.com", null],
    ["https://user:pass@crestgate.com", null],
    ["localhost", null],
    ["192.168.0.1", null],
    ["not a site.com", null],
  ])("reads the website %s", (raw, expected) => {
    expect(normalizeWebsite(raw)).toBe(expected);
  });

  it.each([
    ["@Crestgate.Homes", "crestgate.homes"],
    ["https://www.instagram.com/crestgate/?hl=en", "crestgate"],
    ["https://evil.com/crestgate", null],
    ["crest gate", null],
    ["a".repeat(31), null],
  ])("reads the Instagram name %s", (raw, expected) => {
    expect(normalizeInstagram(raw)).toBe(expected);
  });
});

describe("cardConfigSchema", () => {
  const problems = (config: unknown) =>
    cardConfigSchema
      .safeParse(config)
      .error?.issues.map(({ path }) => path.join(".")) ?? [];

  it("accepts its own output again", () => {
    const card = testCard();
    expect(cardConfigSchema.parse(card)).toEqual(card);
  });

  it.each([
    ["phone", "12345"],
    ["email", "ada@"],
    ["website", "javascript:alert(1)"],
    ["instagram", "no spaces please"],
    ["name", "  "],
  ])("refuses a bad %s", (key, value) => {
    const card = testCard();
    expect(
      problems({ ...card, details: { ...card.details, [key]: value } }),
    ).toContain(`details.${key}`);
  });

  it.each(["name", "address"])("says what to type for ọ̀ in the %s", (key) => {
    const card = testCard();
    const result = cardConfigSchema.safeParse({
      ...card,
      details: { ...card.details, [key]: "Adébáyọ̀" },
    });
    expect(result.error?.issues[0]).toMatchObject({
      path: ["details", key],
      message: "We can’t print “ọ̀” yet. Use “ọ” instead.",
    });
  });

  it.each([
    ["whatsapp", "phone"],
    ["website", "website"],
    ["instagram", "instagram"],
  ] as const)("needs the detail a %s code is made from", (type, key) => {
    const card = testCard({ qr: { type, side: "back", message: "" } });
    expect(
      problems({ ...card, details: { ...card.details, [key]: "" } }),
    ).toEqual(["qr"]);
  });

  it("can't put a real logo on a name-only card", () => {
    expect(problems({ ...testCard(), mode: "name" })).toContain("logo");
  });
});

/** The outer edges of everything drawn, strokes and letters aside. */
function extent(config: CardConfig) {
  const code = { modules: 29, path: "M0 0h29v29h-29z" };
  return Object.values(composeCard(config, code)).map((side) => ({
    side,
    boxes: side.items.map((item) => {
      if (item.kind === "text") return [item.x, item.y, item.x, item.y];
      if (item.kind !== "path")
        return [item.x, item.y, item.x + item.size, item.y + item.size];
      // Our own paths: absolute M/L/H/V, or the code's relative squares.
      if (item.d === code.path) {
        const size = 29 * item.scale;
        return [item.x, item.y, item.x + size, item.y + size];
      }
      const xs: number[] = [];
      const ys: number[] = [];
      for (const [, command, rest] of item.d.matchAll(/([MLHV])([^A-Z]*)/g)) {
        const values = rest.trim().split(/\s+/).map(Number);
        if (command !== "V") xs.push(item.x + values[0]);
        if (command === "V") ys.push(item.y + values[0]);
        if (command === "M" || command === "L") ys.push(item.y + values[1]);
      }
      return [
        Math.min(...xs),
        Math.min(...ys),
        Math.max(...xs),
        Math.max(...ys),
      ];
    }),
  }));
}

const LONG = {
  name: "Oluwaseun Adebayo-Williamson Ogunleye",
  title: "Managing Director and Chief Executive",
  email: "oluwaseun.ogunleye@crestgatehomesandproperties.com.ng",
  website: "www.crestgatehomesandproperties.com.ng/lagos",
  address:
    "Suite 14B, Adeola Odeku Commercial Complex, Victoria Island Extension, Lagos State",
};

describe.each(CARD_TEMPLATES)("the $label design", ({ id: template }) => {
  it.each(CARD_SIZES)("fills the 3 mm bleed at $label", ({ id: size }) => {
    for (const qrSide of ["front", "back", null] as const)
      for (const details of [{}, LONG]) {
        const config = testCard({
          template,
          size,
          details,
          qr: qrSide && { type: "vcard", side: qrSide, message: "" },
        });
        for (const { side, boxes } of extent(config)) {
          const right = side.width + BLEED;
          const bottom = side.height + BLEED;
          expect(boxes[0]).toEqual([-BLEED, -BLEED, right, bottom]);
          for (const [x1, y1, x2, y2] of boxes) {
            expect(Math.min(x1, y1)).toBeGreaterThanOrEqual(-BLEED);
            expect(x2).toBeLessThanOrEqual(right + 0.01);
            expect(y2).toBeLessThanOrEqual(bottom + 0.01);
          }
          // Words stay at least 3 mm inside the cut.
          for (const item of side.items)
            if (item.kind === "text") {
              expect(item.x).toBeGreaterThanOrEqual(30);
              expect(item.y).toBeGreaterThan(30);
              expect(item.y).toBeLessThanOrEqual(side.height - 30);
            }
        }
      }
  });

  it("has the QR code only on the chosen side", () => {
    const code = { modules: 29, path: "M0 0h29v29h-29z" };
    const has = (qr: CardConfig["qr"]) => {
      const { front, back } = composeCard(testCard({ template, qr }), code);
      return [front, back].map(({ items }) =>
        items.some((item) => item.kind === "path" && item.d === code.path),
      );
    };
    const qr = { type: "website", message: "" } as const;
    expect(has({ ...qr, side: "front" })).toEqual([true, false]);
    expect(has({ ...qr, side: "back" })).toEqual([false, true]);
    expect(has(null)).toEqual([false, false]);
  });
});

describe("buildVcard", () => {
  const { details } = testCard();

  it("writes a vCard 3.0 that phones import", () => {
    expect(buildVcard(details, "Crestgate Homes").split("\r\n")).toEqual([
      "BEGIN:VCARD",
      "VERSION:3.0",
      "N:Okafor;Ada;;;",
      "FN:Ada Okafor",
      "ORG:Crestgate Homes",
      "TITLE:Lead Agent",
      "TEL;TYPE=CELL,VOICE:+2348031234567",
      "EMAIL;TYPE=INTERNET:ada@crestgate.com.ng",
      "URL:https://crestgate.com.ng",
      "ADR;TYPE=WORK:;;12 Bourdillon Road\\, Ikoyi\\, Lagos;;;;",
      "X-SOCIALPROFILE;TYPE=instagram:https://www.instagram.com/crestgatehomes/",
      "END:VCARD",
      "",
    ]);
  });

  it("can't be used to add fields, and folds long lines by bytes", () => {
    const card = buildVcard(
      {
        ...details,
        name: "Ada\r\nTEL:999; Okafor\\",
        address: "Ọ̀ṣun ".repeat(15),
      },
      "Homes; Ltd, Lagos",
    );
    expect(card).not.toMatch(/^TEL:999/m);
    expect(card).toContain(String.raw`ORG:Homes\; Ltd\, Lagos`);
    for (const line of card.split("\r\n"))
      expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75);
  });

  it("leaves out what wasn't filled in", () => {
    const card = buildVcard(
      {
        name: "Ada",
        title: "",
        phone: "",
        email: "",
        website: "",
        address: "",
        instagram: "",
      },
      "",
    );
    expect(card).toBe(
      "BEGIN:VCARD\r\nVERSION:3.0\r\nN:;Ada;;;\r\nFN:Ada\r\nEND:VCARD\r\n",
    );
  });
});
