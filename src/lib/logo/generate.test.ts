import { describe, expect, it } from "vitest";

import { briefFromRules, completeBrief, matchIndustry } from "./brief";
import { LOGO_PALETTES } from "./color";
import { logoConfigSchema } from "./config";
import { generateLogos, MAX_PAGES, type LogoRequest } from "./generate";
import { getIcon } from "./icons";
import { INDUSTRIES } from "./industries";

const request: LogoRequest = {
  name: "Crestgate Homes",
  tagline: "",
  brief: { industry: matchIndustry("We rent apartments"), moods: ["Premium"] },
  palette: null,
};

describe("generateLogos", () => {
  it("gives the same twelve logos for the same request, every time", () => {
    const first = generateLogos(request, 0);
    expect(first).toHaveLength(12);
    expect(generateLogos(structuredClone(request), 0)).toEqual(first);
    // Asking for a later page first changes nothing.
    const second = generateLogos(request, 1);
    expect(generateLogos(request, 0)).toEqual(first);
    expect(generateLogos(request, 1)).toEqual(second);
  });

  it("pins the first idea, so a code change can't reshuffle silently", () => {
    const { font, layout, icon, primary } = generateLogos(request, 0)[0];
    expect({ font, layout, icon, primary }).toMatchInlineSnapshot(`
      {
        "font": "playfair-display",
        "icon": "key",
        "layout": "badge",
        "primary": "#0f5c63",
      }
    `);
  });

  it("changes when the name or the feel changes", () => {
    const first = generateLogos(request, 0);
    const look = (logos: typeof first) =>
      logos.map(({ font, icon, layout }) => [font, icon, layout]);
    expect(
      look(generateLogos({ ...request, name: "Keystone Homes" }, 0)),
    ).not.toEqual(look(first));
  });

  it("is varied: every layout three times, many fonts and palettes", () => {
    const ideas = generateLogos(request, 0);
    const count = (key: "layout" | "font" | "primary") =>
      Map.groupBy(ideas, (idea) => idea[key]);
    expect([...count("layout").values()].map((ideas) => ideas.length)).toEqual([
      3, 3, 3, 3,
    ]);
    expect(count("font").size).toBeGreaterThanOrEqual(10);
    expect(count("primary").size).toBeGreaterThanOrEqual(8);
  });

  it("never repeats an idea while the customer keeps pressing Show more", () => {
    const all = Array.from({ length: MAX_PAGES }, (_, page) =>
      generateLogos(request, page),
    ).flat();
    expect(all).toHaveLength(12 * MAX_PAGES);
    expect(new Set(all.map((idea) => JSON.stringify(idea))).size).toBe(
      all.length,
    );
  });

  it("only makes valid logos, with fonts that can write the name", () => {
    for (const name of ["Crestgate Homes", "Mama Ọlá Kitchen", "Ṣẹ́gun & Sons"])
      for (const idea of generateLogos({ ...request, name }, 0))
        expect(logoConfigSchema.safeParse(idea).error).toBeUndefined();
  });

  it("keeps to the customer's colours", () => {
    const { id, primary } = LOGO_PALETTES[3];
    const ideas = generateLogos({ ...request, palette: id }, 0);
    expect(new Set(ideas.map((idea) => idea.primary))).toEqual(
      new Set([primary]),
    );
  });

  it("gives nothing rather than broken letters", () => {
    expect(generateLogos({ ...request, name: "公司" }, 0)).toEqual([]);
  });
});

describe("the brief, from rules", () => {
  it.each([
    ["We rent apartments in Lekki", "real-estate"],
    ["We cook and deliver Nigerian food", "food"],
    ["qwerty zxcv", null],
  ])("%s → %s", (description, industry) => {
    expect(matchIndustry(description)).toBe(industry);
  });

  it("uses the customer's feel, then their words, then the industry's", () => {
    const input = { description: "A luxury bakery", industry: null, moods: [] };
    expect(briefFromRules(input)?.moods).toEqual(["Premium"]);
    expect(briefFromRules({ ...input, moods: ["Bold"] })?.moods).toEqual([
      "Bold",
    ]);
    expect(
      completeBrief({ ...input, description: "Bakery" }, null).moods.length,
    ).toBeGreaterThan(0);
  });

  it("only lists icons we have", () => {
    for (const { icons } of INDUSTRIES)
      for (const icon of icons) expect(getIcon(icon), icon).not.toBeNull();
  });
});
