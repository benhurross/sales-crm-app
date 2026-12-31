import { Document, Packer, Paragraph, TextRun } from "docx";

/** A piece of text on a PDF page, as the PDF reader gives it: its position is the baseline's start in points. */
export interface TextPiece {
  str: string;
  x: number;
  y: number;
  /** The text's width in points. */
  width: number;
  /** The text's height, close to its font size. */
  height: number;
}

export interface WordParagraph {
  text: string;
  size: number;
  rtl: boolean;
}

/**
 * Rebuilds a page's paragraphs from its text pieces: pieces on one baseline make a line, read left to right
 * (right to left for Arabic), and a gap wider than a line starts a new paragraph.
 */
export function pageParagraphs(pieces: TextPiece[]): WordParagraph[] {
  const lines: { y: number; size: number; pieces: TextPiece[] }[] = [];
  for (const p of pieces.filter((p) => p.str.trim())) {
    const line = lines.find((l) => Math.abs(l.y - p.y) < Math.max(l.size, p.height) * 0.5);
    if (line) {
      line.pieces.push(p);
      line.size = Math.max(line.size, p.height);
    } else lines.push({ y: p.y, size: p.height, pieces: [p] });
  }
  lines.sort((a, b) => b.y - a.y);

  const paragraphs: WordParagraph[] = [];
  let prev: (typeof lines)[number] | undefined;
  for (const line of lines) {
    const { text, rtl } = lineText(line.pieces, line.size);
    const last = paragraphs.at(-1);
    const joins = last && prev && prev.y - line.y < line.size * 1.8 && Math.abs(prev.size - line.size) < 1.5 && last.rtl === rtl;
    if (joins) last.text = `${last.text} ${text}`;
    else paragraphs.push({ text, size: Math.round(line.size), rtl });
    prev = line;
  }
  return paragraphs;
}

const ARABIC = /[\u0600-\u06ff\u0750-\u077f\ufb50-\ufdff\ufe70-\ufeff]/;

/**
 * A line's text in reading order. Pieces are taken left to right as they sit on the page, with a space only
 * where there is a visible gap. A mostly Arabic line is then read right to left, keeping runs of numbers and
 * Latin text the right way round.
 */
function lineText(pieces: TextPiece[], size: number): { text: string; rtl: boolean } {
  const shown = [...pieces].sort((a, b) => a.x - b.x);
  // the separator before each piece: a space where the gap from the previous piece is visible
  const seps = shown.map((p, i) => (i && p.x - (shown[i - 1].x + shown[i - 1].width) > size * 0.15 ? " " : ""));
  // a line is Arabic when it has more Arabic letters than Latin ones
  const all = shown.map((p) => p.str).join("");
  const rtl = (all.match(new RegExp(ARABIC, "g"))?.length ?? 0) > (all.match(/[A-Za-z]/g)?.length ?? 0);
  let text: string;
  if (!rtl) text = shown.map((p, i) => seps[i] + p.str).join("");
  else {
    // each Arabic piece stands alone; neighbouring other pieces form a run read left to right
    const groups: number[][] = [];
    shown.forEach((p, i) => {
      const last = groups.at(-1);
      if (last && !ARABIC.test(p.str) && !ARABIC.test(shown[last.at(-1)!].str)) last.push(i);
      else groups.push([i]);
    });
    text = groups
      .reverse()
      .map((g, k) => {
        const run = g.map((i, n) => (n ? seps[i] : "") + shown[i].str).join("");
        return (ARABIC.test(run) ? run : endFirst(run)) + (k < groups.length - 1 ? seps[g[0]] : "");
      })
      .join("");
  }
  // NFKC turns the joined letter shapes some PDFs store back into ordinary Arabic letters,
  // and the Persian forms of yeh and heh, which Arabic fonts often use, into the Arabic ones
  text = text
    .normalize("NFKC")
    .replace(/\u06cc/g, "\u064a")
    .replace(/\u06be/g, "\u0647");
  return { text: (rtl ? text : endFirst(text)).replace(/\s+/g, " ").trim(), rtl };
}

/** In right-to-left text a closing full stop or comma sits at the left, so it is read first; put it back at the end. */
const endFirst = (text: string) => text.replace(/^([.,:;!?،؛]+)([^]+)$/, "$2$1");

/** A Word document with each PDF page's paragraphs, a new page for each PDF page. */
export async function wordDocument(pages: WordParagraph[][]): Promise<Blob> {
  const body = pages.flatMap((paragraphs, i) =>
    paragraphs.map(
      (p, j) =>
        new Paragraph({
          bidirectional: p.rtl,
          pageBreakBefore: i > 0 && j === 0,
          spacing: { after: 120 },
          // text much larger than the body reads as a heading
          children: [
            new TextRun({
              text: p.text,
              size: Math.min(Math.max(p.size, 8), 40) * 2,
              bold: p.size >= 15,
              rightToLeft: p.rtl,
            }),
          ],
        }),
    ),
  );
  return Packer.toBlob(
    new Document({
      sections: [{ children: body.length ? body : [new Paragraph("")] }],
    }),
  );
}
