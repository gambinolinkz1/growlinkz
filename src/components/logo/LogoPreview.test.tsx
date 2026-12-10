import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { LAYOUTS } from "@/lib/logo/config";
import { testLogo } from "@/lib/logo/test-config";

import { LogoPreview, LogoStage } from "./LogoPreview";

describe("logo previews", () => {
  it("are watermarked unless the caller turns it off", () => {
    for (const { id: layout } of LAYOUTS) {
      const html = renderToStaticMarkup(
        <LogoPreview config={testLogo({ layout })} />,
      );
      expect(html).toContain("data-watermark");
      expect(html).toContain("Growlinkz preview");
    }
    expect(
      renderToStaticMarkup(
        <LogoPreview config={testLogo()} watermark={false} />,
      ),
    ).not.toContain("Growlinkz preview");
  });

  it("watermarks every mockup, not only the plain ones", () => {
    const html = renderToStaticMarkup(<LogoStage config={testLogo()} />);
    // White, dark, shop sign, phone banner and phone picture.
    expect(html.match(/data-watermark/g)).toHaveLength(5);
  });

  it("never holds the outlines we sell, and escapes the name", () => {
    const html = renderToStaticMarkup(
      <LogoPreview config={testLogo({ name: "<b>Ada</b>" })} />,
    );
    expect(html).toContain("<text");
    expect(html).not.toContain("<b>");
  });
});
