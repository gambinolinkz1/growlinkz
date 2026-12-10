/** The parts of opentype.js 2 we use; it ships no types of its own. */
declare module "opentype.js" {
  export type PathCommand =
    | { type: "M" | "L"; x: number; y: number }
    | { type: "Q"; x1: number; y1: number; x: number; y: number }
    | {
        type: "C";
        x1: number;
        y1: number;
        x2: number;
        y2: number;
        x: number;
        y: number;
      }
    | { type: "Z" };
  export type Path = { commands: PathCommand[] };
  export type BoundingBox = { x1: number; y1: number; x2: number; y2: number };
  export type Glyph = {
    advanceWidth?: number;
    getPath(x: number, y: number, fontSize: number): Path;
    getBoundingBox(): BoundingBox;
  };
  export type Font = {
    unitsPerEm: number;
    tables: Record<string, unknown>;
    charToGlyphIndex(char: string): number;
    charToGlyph(char: string): Glyph;
  };
  export function parse(buffer: ArrayBuffer): Font;
}
