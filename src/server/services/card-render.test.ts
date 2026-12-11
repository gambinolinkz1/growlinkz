import { inflateSync } from "node:zlib";

import jsQR from "jsqr";
import { PDFDocument } from "pdf-lib";
import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { CARD_TEMPLATES } from "@/lib/cards/config";
import { testCard } from "@/lib/cards/test-config";

import { makeQr } from "./card-qr";
import { cardQr, renderCardFiles } from "./card-render";

/** What a phone's camera app would read from a picture. */
async function scan(png: Buffer) {
  const { data, info } = await sharp(png)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return (
    jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data ?? null
  );
}

describe("the QR code", () => {
  const { details } = testCard();
  const business = "Crestgate Homes";

  it.each([
    ["whatsapp", "", "https://wa.me/2348031234567"],
    [
      "whatsapp",
      "Hi & hello, I got your card?",
      "https://wa.me/2348031234567?text=Hi%20%26%20hello%2C%20I%20got%20your%20card%3F",
    ],
    ["website", "", "https://crestgate.com.ng"],
    ["instagram", "", "https://www.instagram.com/crestgatehomes/"],
  ] as const)("for %s %s opens the right link", async (type, message, link) => {
    const qr = { type, side: "back", message } as const;
    const files = await renderCardFiles(testCard({ qr }));
    expect(await scan(files["back-png"])).toBe(link);
    expect(await scan(files["front-png"])).toBeNull();
    expect(makeQr({ business, details, qr }).content).toBe(link);
  });

  it("holds a whole contact card, without folded lines", async () => {
    const files = await renderCardFiles(
      testCard({ qr: { type: "vcard", side: "front", message: "" } }),
    );
    const contact = await scan(files["front-png"]);
    expect(contact).toContain("\r\nFN:Ada Okafor\r\nORG:Crestgate Homes\r\n");
    expect(contact).toContain("TEL;TYPE=CELL,VOICE:+2348031234567");
    expect(contact).not.toMatch(/\r\n /);
  });

  it("drops the address rather than get too fine to print", () => {
    const { modules, content } = makeQr({
      business: "Crestgate Homes and Properties Limited",
      details: {
        ...details,
        name: "Oluwaseun Adebayo-Williamson Ogunleye",
        title: "Managing Director and Chief Executive",
        email: "oluwaseun.ogunleye@crestgatehomesandproperties.com",
        website: "www.crestgatehomesandproperties.com.ng/lagos",
        address: "Suite 14B, Adeola Odeku Commercial Complex, ".repeat(2),
      },
      qr: { type: "vcard", side: "back", message: "" },
    });
    expect(modules).toBeLessThanOrEqual(57);
    expect(content).toContain("TEL;");
    expect(content).not.toContain("ADR;");
  });
});

const MM = 72 / 25.4;
const round = (value: number) => Math.round(value * 100) / 100;

describe("the print files", () => {
  it.each([
    ["us", 88.9, 50.8, 1050, 600],
    ["ng", 90, 55, 1063, 650],
  ] as const)("are exact at size %s", async (size, w, h, pxW, pxH) => {
    const files = await renderCardFiles(testCard({ size }));
    const pdf = await PDFDocument.load(files["print-pdf"]);
    expect(pdf.getPageCount()).toBe(2);
    for (const page of pdf.getPages()) {
      const [trim, bleed, media] = [
        page.getTrimBox(),
        page.getBleedBox(),
        page.getMediaBox(),
      ];
      expect([trim.width, trim.height].map(round)).toEqual(
        [w * MM, h * MM].map(round),
      );
      // 3 mm on every side.
      expect([bleed.width, bleed.height].map(round)).toEqual(
        [(w + 6) * MM, (h + 6) * MM].map(round),
      );
      expect(round(trim.x - bleed.x)).toBe(round(3 * MM));
      expect(round(trim.y - bleed.y)).toBe(round(3 * MM));
      expect(media.width).toBeGreaterThan(bleed.width);
      expect(media.height).toBeGreaterThan(bleed.height);
    }
    for (const kind of ["front-png", "back-png"] as const)
      expect(await sharp(files[kind]).metadata()).toMatchObject({
        width: pxW,
        height: pxH,
        density: 300,
      });
  });

  it("puts crop marks outside the bleed, on the cut lines", async () => {
    const files = await renderCardFiles(testCard());
    const page = (await PDFDocument.load(files["print-pdf"])).getPage(0);
    const [trim, bleed] = [page.getTrimBox(), page.getBleedBox()];
    const content = pageContent(files["print-pdf"])[0];
    const marks = [
      ...content.matchAll(
        /([\d.]+) ([\d.]+) m\s+(?:[\d.]+ [\d.]+ m\s+)*([\d.]+) ([\d.]+) l\s+S/g,
      ),
    ].map((match) => match.slice(1).map(Number));
    expect(marks).toHaveLength(8);
    for (const [x1, y1, x2, y2] of marks) {
      const vertical = round(x1) === round(x2);
      const onCut = vertical
        ? [trim.x, trim.x + trim.width]
        : [trim.y, trim.y + trim.height];
      expect(onCut.map(round)).toContain(round(vertical ? x1 : y1));
      const [from, to] = vertical ? [y1, y2] : [x1, x2];
      const [low, high] = vertical
        ? [bleed.y, bleed.y + bleed.height]
        : [bleed.x, bleed.x + bleed.width];
      expect(Math.max(from, to) < low || Math.min(from, to) > high).toBe(true);
    }
  });

  it("has only shapes: no fonts, live text or broken numbers", async () => {
    for (const { id: template } of CARD_TEMPLATES) {
      const pdf = (await renderCardFiles(testCard({ template })))["print-pdf"];
      const pages = pageContent(pdf);
      expect(pages).toHaveLength(2);
      for (const content of pages) {
        expect(content).not.toMatch(/\bT[fjJ]\b|NaN|undefined/);
        expect(content.length).toBeGreaterThan(500);
      }
      const loaded = await PDFDocument.load(pdf);
      for (const page of loaded.getPages())
        expect(String(page.node.Resources())).not.toMatch(/\/F[\w-]+ \d+ 0 R/);
    }
  }, 30_000);

  it("carry no watermark and include the contact card", async () => {
    const files = await renderCardFiles(testCard());
    expect(files.contact.toString()).toMatch(/^BEGIN:VCARD\r\nVERSION:3\.0/);
    expect(files["print-pdf"].toString("latin1")).not.toMatch(/preview/i);
    expect(cardQr(testCard({ qr: null }))).toBeNull();
  });
});

/** The drawing commands of each page. */
function pageContent(pdf: Buffer) {
  const text = pdf.toString("latin1");
  return [...text.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)].flatMap(
    ([, body]) => {
      const raw = Buffer.from(body, "latin1");
      try {
        const content = inflateSync(raw).toString("latin1");
        return / (?:m|l|c)\s/.test(content) ? [content] : [];
      } catch {
        return [];
      }
    },
  );
}
