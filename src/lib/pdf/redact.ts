import type { TextPiece } from "./word";

/** A black box on a page, in fractions of the page as it is displayed, from its top left corner. */
export interface RedactBox {
  page: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

const ARABIC = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;
const fold = (s: string) => s.normalize("NFKC").toLowerCase();

/**
 * Where `query` appears in a page's text pieces, as rectangles [x0, y0, x1, y1] in PDF points.
 * A match's place inside a piece is estimated from its share of the piece's width, as `measure`
 * gives it (by default, its share of the letters), counted from the right in Arabic.
 */
export function textMatches(
  pieces: TextPiece[],
  query: string,
  measure: (text: string) => number = (text) => text.length,
): [number, number, number, number][] {
  const q = fold(query.trim());
  if (!q) return [];
  const out: [number, number, number, number][] = [];
  for (const p of pieces) {
    const s = fold(p.str);
    for (let i = s.indexOf(q); i >= 0; i = s.indexOf(q, i + q.length)) {
      const whole = measure(s);
      let [a, b] = [measure(s.slice(0, i)) / whole, measure(s.slice(0, i + q.length)) / whole];
      if (ARABIC.test(s)) [a, b] = [1 - b, 1 - a];
      out.push([p.x + p.width * a - 2, p.y - p.height * 0.25, p.x + p.width * b + 2, p.y + p.height]);
    }
  }
  return out;
}
