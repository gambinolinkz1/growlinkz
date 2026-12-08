import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";
import { z } from "zod";

import { matchScumlCategory, toScumlCard } from "./scuml-logic";

// The list every database gets, read from the migration that inserts it.
const sql = readFileSync(
  "prisma/migrations/20261208150000_replace_scuml_categories/migration.sql",
  "utf8",
);
const list = z
  .array(
    z.object({
      slug: z.string(),
      name: z.string(),
      keywords: z.array(z.string()).min(1),
      source: z.enum(["SCUML Regs 2013", "Kuda"]),
    }),
  )
  .parse(JSON.parse(sql.split("$list$")[1]));
const rows = list
  .map((row) => ({
    ...row,
    id: `id-${row.slug}`,
    status: "PENDING_LAWYER_APPROVAL" as const,
  }))
  .sort((a, b) => a.slug.localeCompare(b.slug));

const slugFor = (description: string) =>
  matchScumlCategory(description, "LTD", rows)?.category.slug ?? null;

describe("the shipped category list", () => {
  it("has 19 categories from the regulations and 2 from Kuda", () => {
    const count = (source: string) =>
      list.filter((row) => row.source === source).length;
    expect([count("SCUML Regs 2013"), count("Kuda")]).toEqual([19, 2]);
    expect(new Set(list.map((row) => row.slug)).size).toBe(21);
  });

  it("matches every category by each of its own keywords", () => {
    for (const row of rows) {
      for (const keyword of row.keywords) {
        expect(
          matchScumlCategory(`We do ${keyword}`, "LTD", [row]),
          `${row.slug}: ${keyword}`,
        ).not.toBeNull();
      }
    }
  });
});

describe("matchScumlCategory", () => {
  it.each([
    ["We sell and rent apartments in Lekki", "real-estate"],
    ["PROPERTIES for sale", "real-estate"],
    ["Office leasing", "real-estate"],
    ["We import cars", "car-dealers"],
    ["Car rentals in Ikeja", "car-dealers"],
    ["Handmade jewellery", "jewellery"],
    ["A team of lawyers", "legal"],
    ["Chartered accountants", "accountants"],
    ["External auditors", "accountants"],
    ["Tax consultancy", "tax-consultants"],
    ["Management consultants", "consultants"],
    ["A nonprofit for girls", "non-profit"],
    ["A guesthouse in Jos", "hotels"],
    ["Guided tours of Lagos", "travel-agencies"],
    ["Sports betting shop", "betting-lottery"],
  ])("%s → %s", (description, slug) => {
    expect(slugFor(description)).toBe(slug);
  });

  it.each([
    "We sell sneakers online",
    "We care for the elderly",
    "We build landing pages",
    "Lawn mowing and landscaping",
    "Taxi booking app",
    "Email automation software",
    "Gaming tournaments",
    "A trusted bakery",
    "Our team cares about cakes",
  ])("%s → no match", (description) => {
    expect(slugFor(description)).toBeNull();
  });

  it("reports the words that matched", () => {
    expect(matchScumlCategory("We sell Apartments", "LTD", rows)?.basedOn).toBe(
      "Apartments",
    );
  });

  it("treats an incorporated trustee as an NGO", () => {
    expect(
      matchScumlCategory("We teach children music", "TRUSTEE", rows),
    ).toMatchObject({ category: { slug: "non-profit" }, basedOn: null });
  });

  it("never invents a category when the table is empty", () => {
    expect(matchScumlCategory("We sell apartments", "TRUSTEE", [])).toBeNull();
  });
});

describe("toScumlCard", () => {
  it("has no card without a match", () => {
    expect(toScumlCard(null)).toBeNull();
  });

  it("shows the category, and whether the lawyer has approved it", () => {
    const category = rows[0];
    expect(toScumlCard({ category, basedOn: null })).toEqual({
      categoryName: category.name,
      pendingApproval: true,
    });
    expect(
      toScumlCard({
        category: { ...category, status: "APPROVED" },
        basedOn: null,
      })?.pendingApproval,
    ).toBe(false);
  });
});
