import { degrees, PDFDocument, StandardFonts } from "pdf-lib";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import {
  addMarks,
  compressLossless,
  extractPages,
  fillForm,
  formFields,
  imagesToPdf,
  mergePdfs,
  organizePdf,
  pageSizes,
  parseRanges,
  redactPdf,
  splitPdf,
  stampPdf,
  toPageSpace,
} from "../src/lib/pdf/edit";
import { textMatches } from "../src/lib/pdf/redact";
import { pageParagraphs, type TextPiece } from "../src/lib/pdf/word";

/** A PDF whose pages each say their number, so their order can be checked. */
async function samplePdf(pages: number, size: [number, number] = [595, 842]) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 1; i <= pages; i++) doc.addPage(size).drawText(`page ${i}`, { x: 50, y: 50, size: 12, font });
  doc.setTitle("sample");
  return doc.save();
}

const open = (bytes: Uint8Array) => PDFDocument.load(bytes);
const widths = async (bytes: Uint8Array) => (await open(bytes)).getPages().map((p) => p.getWidth());

describe("page ranges", () => {
  it("reads pages, ranges and open-ended ranges", () => {
    expect(parseRanges("1-3, 5, 8-", 9)).toEqual([[0, 1, 2], [4], [7, 8]]);
    expect(parseRanges("-2", 5)).toEqual([[0, 1]]);
  });

  it("rejects pages outside the document and nonsense", () => {
    expect(parseRanges("0", 5)).toBeNull();
    expect(parseRanges("4-6", 5)).toBeNull();
    expect(parseRanges("3-1", 5)).toBeNull();
    expect(parseRanges("a", 5)).toBeNull();
    expect(parseRanges("", 5)).toBeNull();
  });
});

describe("merge, split and organize", () => {
  it("merges files in order", async () => {
    const merged = await mergePdfs([await samplePdf(2, [300, 400]), await samplePdf(3, [500, 400])]);
    expect(await widths(merged)).toEqual([300, 300, 500, 500, 500]);
  });

  it("extracts pages in the order given, and splits into one file per group", async () => {
    const file = await samplePdf(4);
    expect((await open(await extractPages(file, [3, 0]))).getPageCount()).toBe(2);
    const parts = await splitPdf(file, [[0, 1], [2], [3]]);
    expect(await Promise.all(parts.map(async (p) => (await open(p)).getPageCount()))).toEqual([2, 1, 1]);
  });

  it("reorders, turns and drops pages", async () => {
    const merged = await mergePdfs([await samplePdf(1, [100, 200]), await samplePdf(1, [300, 200]), await samplePdf(1, [500, 200])]);
    const out = await open(
      await organizePdf(merged, [
        { index: 2, rotation: 90 },
        { index: 0, rotation: -90 },
      ]),
    );
    expect(out.getPages().map((p) => [p.getWidth(), p.getRotation().angle])).toEqual([
      [500, 90],
      [100, 270],
    ]);
  });

  it("re-saves without losing pages", async () => {
    expect((await open(await compressLossless(await samplePdf(3)))).getPageCount()).toBe(3);
  });
});

describe("numbers, watermarks and images", () => {
  it("stamps every page and keeps the page count", async () => {
    const out = await stampPdf(await samplePdf(3), { numbers: { position: "bottom-center", format: "n-of-total", start: 1 }, watermark: { text: "CONFIDENTIAL", opacity: 0.2 } });
    expect((await open(out)).getPageCount()).toBe(3);
    expect(out.length).toBeGreaterThan((await samplePdf(3)).length);
  });

  it("refuses a watermark in Arabic, which the standard font cannot write", async () => {
    await expect(stampPdf(await samplePdf(1), { watermark: { text: "سري", opacity: 0.2 } })).rejects.toThrow("latin-only");
  });

  it("makes one page per image, on A4 or at the image's size", async () => {
    const png = new Uint8Array(
      await sharp({ create: { width: 800, height: 400, channels: 3, background: "#336699" } })
        .png()
        .toBuffer(),
    );
    const jpg = new Uint8Array(
      await sharp({ create: { width: 400, height: 800, channels: 3, background: "#996633" } })
        .jpeg()
        .toBuffer(),
    );
    const a4 = await open(
      await imagesToPdf(
        [
          { bytes: png, type: "png" },
          { bytes: jpg, type: "jpg" },
        ],
        "a4",
      ),
    );
    // a wide image gets a landscape page
    expect(a4.getPages().map((p) => Math.round(p.getWidth()))).toEqual([842, 595]);
    const own = await open(await imagesToPdf([{ bytes: png, type: "png" }], "image"));
    expect(own.getPage(0).getSize()).toEqual({ width: 600, height: 300 });
  });
});

describe("writing and signing on pages", () => {
  it("maps a point on the displayed page to the page's own coordinates at every rotation", () => {
    const page = { width: 600, height: 800 };
    expect(toPageSpace({ ...page, rotation: 0 }, 10, 20)).toEqual({ x: 10, y: 780 });
    expect(toPageSpace({ ...page, rotation: 90 }, 10, 20)).toEqual({ x: 20, y: 10 });
    expect(toPageSpace({ ...page, rotation: 180 }, 10, 20)).toEqual({ x: 590, y: 20 });
    expect(toPageSpace({ ...page, rotation: 270 }, 10, 20)).toEqual({ x: 580, y: 790 });
  });

  it("reports page sizes as displayed, after rotation", async () => {
    const doc = await open(await samplePdf(2, [600, 800]));
    doc.getPage(1).setRotation(degrees(90));
    expect(await pageSizes(await doc.save())).toEqual([
      { width: 600, height: 800 },
      { width: 800, height: 600 },
    ]);
  });

  it("writes text and places a signature image", async () => {
    const png = new Uint8Array(
      await sharp({ create: { width: 200, height: 80, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
        .png()
        .toBuffer(),
    );
    const file = await samplePdf(2);
    const out = await addMarks(file, [
      { kind: "text", page: 0, x: 0.1, y: 0.1, text: "Ahmed Ali\nRiyadh", size: 12 },
      { kind: "image", page: 1, x: 0.5, y: 0.8, width: 0.25, png, aspect: 2.5 },
    ]);
    expect((await open(out)).getPageCount()).toBe(2);
    expect(out.length).toBeGreaterThan(file.length);
  });
});

describe("forms", () => {
  async function formPdf() {
    const doc = await PDFDocument.create();
    const page = doc.addPage([595, 842]);
    const form = doc.getForm();
    form.createTextField("name").addToPage(page, { x: 50, y: 700, width: 200, height: 20 });
    form.createCheckBox("agree").addToPage(page, { x: 50, y: 650, width: 15, height: 15 });
    const city = form.createDropdown("city");
    city.addOptions(["Jeddah", "Riyadh"]);
    city.addToPage(page, { x: 50, y: 600, width: 200, height: 20 });
    return doc.save();
  }

  it("lists the fields and fills them in", async () => {
    const file = await formPdf();
    expect((await formFields(file)).map((f) => [f.name, f.type])).toEqual([
      ["name", "text"],
      ["agree", "checkbox"],
      ["city", "choice"],
    ]);
    const filled = await formFields(await fillForm(file, { name: "Gamma LLC", agree: true, city: "Riyadh" }, false));
    expect(filled.map((f) => f.value)).toEqual(["Gamma LLC", true, "Riyadh"]);
  });

  it("flattens the answers into the page", async () => {
    expect(await formFields(await fillForm(await formPdf(), { name: "Gamma LLC" }, true))).toEqual([]);
  });

  it("finds no fields in a PDF without a form", async () => {
    expect(await formFields(await samplePdf(1))).toEqual([]);
  });
});

describe("PDF to Word", () => {
  // pieces are placed as on the page; a character is about half the size wide
  const piece = (str: string, x: number, y: number, height = 11, width = str.length * height * 0.5): TextPiece => ({ str, x, y, width, height });

  it("joins pieces into lines and lines into paragraphs, and keeps headings apart", () => {
    const paragraphs = pageParagraphs([
      piece("Insurance Proposal", 72, 760, 20),
      piece("Gamma runs two", 72, 700),
      piece("factories.", 160, 700),
      piece("They employ 400 staff.", 72, 687),
      piece("Next steps", 72, 640),
    ]);
    expect(paragraphs.map((p) => p.text)).toEqual(["Insurance Proposal", "Gamma runs two factories. They employ 400 staff.", "Next steps"]);
    expect(paragraphs[0].size).toBe(20);
  });

  it("reads Arabic lines right to left, with a space only between words", () => {
    // "الكلمة الأولى" set one letter at a time, right to left, with a gap between the two words
    const word1 = [..."الكلمة"].map((c, i) => piece(c, 400 - i * 5, 700, 11, 5));
    const word2 = [..."الأولى"].map((c, i) => piece(c, 360 - i * 5, 700, 11, 5));
    expect(pageParagraphs([...word2, ...word1])).toEqual([{ text: "الكلمة الأولى", size: 11, rtl: true }]);
  });

  it("keeps numbers and Latin words the right way round inside Arabic", () => {
    const line = [piece("منذ", 300, 700, 11, 15), ...[..."2004"].map((c, i) => piece(c, 260 + i * 5, 700, 11, 5)), piece("عام", 220, 700, 11, 15)];
    expect(pageParagraphs(line)[0].text).toBe("منذ 2004 عام");
  });

  it("puts a full stop shown at the left of right-to-left text back at the end", () => {
    const line = [piece("مرخص من هيئة التأمين", 300, 700, 11, 90), piece(".(AP Plus)", 240, 700, 11, 50)];
    expect(pageParagraphs(line)[0].text).toBe("مرخص من هيئة التأمين (AP Plus).");
  });

  it("turns joined Arabic letter shapes into ordinary letters", () => {
    expect(pageParagraphs([piece("\ufedf\ufee4\ufee0\ufed2", 300, 700, 11, 30)])[0].text).toBe("لملف");
  });
});

describe("black out", () => {
  const piece = (str: string, x = 100, width = 100): TextPiece => ({ str, x, y: 500, width, height: 10 });

  it("finds every match inside a piece, ignoring case", () => {
    const [a, b] = textMatches([piece("iban SA03 and sa03")], "sa03");
    expect(a[0]).toBeCloseTo(100 + (5 / 18) * 100 - 2);
    expect(a[2]).toBeCloseTo(100 + (9 / 18) * 100 + 2);
    expect(b[0]).toBeCloseTo(100 + (14 / 18) * 100 - 2);
    expect(a[1]).toBeLessThan(500);
    expect(a[3]).toBe(510);
  });

  it("counts Arabic matches from the right", () => {
    const [[x0, , x1]] = textMatches([piece("رقم الهوية")], "رقم");
    expect(x0).toBeCloseTo(100 + 0.7 * 100 - 2);
    expect(x1).toBeCloseTo(202);
  });

  it("places a match by measured width when given one", () => {
    const wide = (text: string) => [...text].reduce((w, c) => w + (c === "w" ? 3 : 1), 0);
    const [[x0, , x1]] = textMatches([piece("WWab", 100, 80)], "ab", wide);
    expect(x0).toBeCloseTo(100 + (6 / 8) * 80 - 2);
    expect(x1).toBeCloseTo(182);
  });

  it("finds nothing for an empty search", () => {
    expect(textMatches([piece("anything")], "  ")).toEqual([]);
  });

  it("replaces only the pages with boxes and leaves the details behind", async () => {
    const jpg = new Uint8Array(await sharp({ create: { width: 20, height: 30, channels: 3, background: "#000" } }).jpeg().toBuffer());
    const out = await open(await redactPdf(await samplePdf(3), [null, { jpg, width: 300, height: 400 }, null]));
    expect(out.getPages().map((p) => [p.getWidth(), p.getHeight()])).toEqual([[595, 842], [300, 400], [595, 842]]);
    expect(out.getTitle()).toBeUndefined();
  });
});
