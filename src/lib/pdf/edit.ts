import { degrees, PDFCheckBox, PDFDocument, PDFDropdown, PDFOptionList, PDFRadioGroup, PDFTextField, rgb, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";

/**
 * The PDF tools' edits. They run wherever they are called: in the browser for users, so files never
 * leave their computer, and in Node for tests.
 */

const load = (file: Uint8Array) => PDFDocument.load(file, { ignoreEncryption: true });

export async function mergePdfs(files: Uint8Array[]): Promise<Uint8Array> {
  const out = await PDFDocument.create();
  for (const file of files) {
    const doc = await load(file);
    for (const page of await out.copyPages(doc, doc.getPageIndices())) out.addPage(page);
  }
  return out.save();
}

/** "1-3, 5, 8-" as zero-based page groups, one per comma; null if any part is invalid. */
export function parseRanges(text: string, pageCount: number): number[][] | null {
  const parts = text
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  if (!parts.length) return null;
  const groups: number[][] = [];
  for (const part of parts) {
    const m = /^(\d*)\s*(-?)\s*(\d*)$/.exec(part);
    if (!m || (!m[1] && !m[3])) return null;
    const from = m[1] ? Number(m[1]) : 1;
    const to = m[2] ? (m[3] ? Number(m[3]) : pageCount) : from;
    if (from < 1 || to > pageCount || from > to) return null;
    groups.push(Array.from({ length: to - from + 1 }, (_, i) => from - 1 + i));
  }
  return groups;
}

/** A new PDF of the given zero-based pages, in that order. */
export async function extractPages(file: Uint8Array, pages: number[]): Promise<Uint8Array> {
  const doc = await load(file);
  const out = await PDFDocument.create();
  for (const page of await out.copyPages(doc, pages)) out.addPage(page);
  return out.save();
}

/** One PDF for each page group. */
export async function splitPdf(file: Uint8Array, groups: number[][]): Promise<Uint8Array[]> {
  return Promise.all(groups.map((g) => extractPages(file, g)));
}

/** The pages to keep, in their new order, each turned by a multiple of 90 degrees. */
export interface PageEdit {
  index: number;
  rotation: number;
}

export async function organizePdf(file: Uint8Array, pages: PageEdit[]): Promise<Uint8Array> {
  const doc = await load(file);
  const out = await PDFDocument.create();
  const copied = await out.copyPages(
    doc,
    pages.map((p) => p.index),
  );
  copied.forEach((page, i) => {
    page.setRotation(degrees((((page.getRotation().angle + pages[i].rotation) % 360) + 360) % 360));
    out.addPage(page);
  });
  return out.save();
}

/** Re-saves the file with compressed object streams; it keeps everything, text included. */
export async function compressLossless(file: Uint8Array): Promise<Uint8Array> {
  return (await load(file)).save({ useObjectStreams: true });
}

/** A page rebuilt from an image of it, for the strong compression. */
export interface PageImage {
  jpg: Uint8Array;
  /** The page's size in points, as it is displayed. */
  width: number;
  height: number;
}

export async function pdfFromPageImages(pages: PageImage[]): Promise<Uint8Array> {
  const out = await PDFDocument.create();
  for (const p of pages) {
    const img = await out.embedJpg(p.jpg);
    out.addPage([p.width, p.height]).drawImage(img, { x: 0, y: 0, width: p.width, height: p.height });
  }
  return out.save({ useObjectStreams: true });
}

/**
 * A redacted copy: each page that has an image in `images` is replaced by it, so the text under its
 * black boxes is gone for good, and the other pages are copied as they are. The copy is a new
 * document, so the original's title, author and other details are left behind.
 */
export async function redactPdf(file: Uint8Array, images: (PageImage | null)[]): Promise<Uint8Array> {
  const src = await load(file);
  const out = await PDFDocument.create();
  const kept = images.flatMap((img, i) => (img ? [] : [i]));
  const copies = new Map((await out.copyPages(src, kept)).map((p, j) => [kept[j], p]));
  for (const [i, img] of images.entries()) {
    if (!img) {
      out.addPage(copies.get(i)!);
      continue;
    }
    const jpg = await out.embedJpg(img.jpg);
    out.addPage([img.width, img.height]).drawImage(jpg, { x: 0, y: 0, width: img.width, height: img.height });
  }
  return out.save({ useObjectStreams: true });
}

/** Whether a standard PDF font can write this text; it cannot write Arabic, for one. */
export function canEncode(font: PDFFont, text: string): boolean {
  try {
    font.encodeText(text);
    return true;
  } catch {
    return false;
  }
}

export interface StampOptions {
  numbers?: {
    position: "bottom-center" | "bottom-right";
    format: "n" | "n-of-total";
    start: number;
  };
  watermark?: { text: string; opacity: number };
}

/** Page numbers and/or a diagonal watermark on every page. The watermark must be in Latin letters. */
export async function stampPdf(file: Uint8Array, opts: StampOptions): Promise<Uint8Array> {
  const doc = await load(file);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  if (opts.watermark && !canEncode(bold, opts.watermark.text)) throw new Error("latin-only");
  const pages = doc.getPages();
  pages.forEach((page, i) => {
    const { width, height } = shown(page);
    if (opts.watermark) {
      const text = opts.watermark.text;
      const diagonal = Math.hypot(width, height);
      const size = Math.min(diagonal / Math.max(text.length, 4) / 0.62, 120);
      const angle = (Math.atan2(height, width) * 180) / Math.PI;
      const w = bold.widthOfTextAtSize(text, size);
      // centred on the page: start half the text's length back along the diagonal
      const rad = (angle * Math.PI) / 180;
      const cx = width / 2 - (w / 2) * Math.cos(rad) + (size / 3) * Math.sin(rad);
      const cy = height / 2 - (w / 2) * Math.sin(rad) - (size / 3) * Math.cos(rad);
      drawText(page, text, cx, cy, {
        font: bold,
        size,
        color: rgb(0.85, 0.1, 0.1),
        opacity: opts.watermark.opacity,
        angle,
      });
    }
    if (opts.numbers) {
      const n = opts.numbers.start + i;
      const label = opts.numbers.format === "n" ? String(n) : `${n} / ${opts.numbers.start + pages.length - 1}`;
      const size = 10;
      const w = font.widthOfTextAtSize(label, size);
      const x = opts.numbers.position === "bottom-center" ? (width - w) / 2 : width - w - 36;
      drawText(page, label, x, 24, {
        font,
        size,
        color: rgb(0.2, 0.2, 0.2),
        opacity: 1,
        angle: 0,
      });
    }
  });
  return doc.save();
}

/** JPG or PNG images, one page each: A4 with a margin, or the image's own size. */
export async function imagesToPdf(images: { bytes: Uint8Array; type: "jpg" | "png" }[], layout: "a4" | "image"): Promise<Uint8Array> {
  const out = await PDFDocument.create();
  for (const image of images) {
    const img = image.type === "png" ? await out.embedPng(image.bytes) : await out.embedJpg(image.bytes);
    if (layout === "image") {
      // at 96 pixels an inch, as the image shows on screen
      const w = img.width * 0.75;
      const h = img.height * 0.75;
      out.addPage([w, h]).drawImage(img, { x: 0, y: 0, width: w, height: h });
      continue;
    }
    const landscape = img.width > img.height;
    const [pw, ph] = landscape ? [841.89, 595.28] : [595.28, 841.89];
    const margin = 36;
    const scale = Math.min((pw - 2 * margin) / img.width, (ph - 2 * margin) / img.height);
    const w = img.width * scale;
    const h = img.height * scale;
    out.addPage([pw, ph]).drawImage(img, {
      x: (pw - w) / 2,
      y: (ph - h) / 2,
      width: w,
      height: h,
    });
  }
  return out.save();
}

/**
 * Text or an image placed on a page. Positions are fractions of the page as it is displayed, measured from its
 * top-left corner; text size is in points, an image's width a fraction of the displayed page width.
 */
export type Mark =
  | {
      kind: "text";
      page: number;
      x: number;
      y: number;
      text: string;
      size: number;
    }
  | {
      kind: "image";
      page: number;
      x: number;
      y: number;
      width: number;
      png: Uint8Array;
      aspect: number;
    };

/** The page's size as displayed, after its rotation. */
function shown(page: PDFPage) {
  const { width, height } = page.getSize();
  const turned = page.getRotation().angle % 180 !== 0;
  return turned ? { width: height, height: width } : { width, height };
}

/**
 * Converts a point on the displayed page (points from its top-left) to the page's own coordinates.
 * A page rotated clockwise by r is drawn on with items rotated counterclockwise by r, so they show upright.
 */
export function toPageSpace(page: { width: number; height: number; rotation: number }, dx: number, dy: number) {
  const { width: w, height: h } = page;
  switch (((page.rotation % 360) + 360) % 360) {
    case 90:
      return { x: dy, y: dx };
    case 180:
      return { x: w - dx, y: dy };
    case 270:
      return { x: w - dy, y: h - dx };
    default:
      return { x: dx, y: h - dy };
  }
}

/** Draws text given its start on the displayed page, measured from the bottom-left as people read it. */
function drawText(
  page: PDFPage,
  text: string,
  x: number,
  y: number,
  o: {
    font: PDFFont;
    size: number;
    color: ReturnType<typeof rgb>;
    opacity: number;
    angle: number;
  },
) {
  const rotation = page.getRotation().angle;
  const at = toPageSpace({ ...page.getSize(), rotation }, x, shown(page).height - y);
  page.drawText(text, {
    x: at.x,
    y: at.y,
    font: o.font,
    size: o.size,
    color: o.color,
    opacity: o.opacity,
    rotate: degrees(rotation + o.angle),
  });
}

/** Each page's size in points as it is displayed. */
export async function pageSizes(file: Uint8Array): Promise<{ width: number; height: number }[]> {
  return (await load(file)).getPages().map(shown);
}

/** Writes the marks onto their pages. Text a standard font cannot write must come as an image instead. */
export async function addMarks(file: Uint8Array, marks: Mark[]): Promise<Uint8Array> {
  const doc = await load(file);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (const mark of marks) {
    const page = doc.getPage(mark.page);
    const { width, height } = shown(page);
    const rotation = page.getRotation().angle;
    const raw = { ...page.getSize(), rotation };
    if (mark.kind === "text") {
      // at a line height of 1.2, the baseline sits about 0.88 of the size below the top of the line
      const lines = mark.text.split("\n");
      lines.forEach((line, i) => {
        const at = toPageSpace(raw, mark.x * width, mark.y * height + mark.size * (0.88 + i * 1.2));
        page.drawText(line, {
          x: at.x,
          y: at.y,
          size: mark.size,
          font,
          color: rgb(0, 0, 0),
          rotate: degrees(rotation),
        });
      });
    } else {
      const img = await doc.embedPng(mark.png);
      const w = mark.width * width;
      const h = w / mark.aspect;
      // an image is placed by its bottom-left corner
      const at = toPageSpace(raw, mark.x * width, mark.y * height + h);
      page.drawImage(img, {
        x: at.x,
        y: at.y,
        width: w,
        height: h,
        rotate: degrees(rotation),
      });
    }
  }
  return doc.save();
}

export interface FormField {
  name: string;
  type: "text" | "checkbox" | "choice";
  value: string | boolean;
  options?: string[];
}

/** The fillable fields of a PDF form; none for a PDF without a form. */
export async function formFields(file: Uint8Array): Promise<FormField[]> {
  const fields = (await load(file)).getForm().getFields();
  return fields.flatMap((f): FormField[] => {
    const name = f.getName();
    if (f instanceof PDFTextField) return [{ name, type: "text", value: f.getText() ?? "" }];
    if (f instanceof PDFCheckBox) return [{ name, type: "checkbox", value: f.isChecked() }];
    if (f instanceof PDFDropdown || f instanceof PDFOptionList)
      return [
        {
          name,
          type: "choice",
          value: f.getSelected()[0] ?? "",
          options: f.getOptions(),
        },
      ];
    if (f instanceof PDFRadioGroup)
      return [
        {
          name,
          type: "choice",
          value: f.getSelected() ?? "",
          options: f.getOptions(),
        },
      ];
    return [];
  });
}

/** Fills the form; flattened, the answers become part of the page and can no longer be changed. */
export async function fillForm(file: Uint8Array, values: Record<string, string | boolean>, flatten: boolean): Promise<Uint8Array> {
  const doc = await load(file);
  const form = doc.getForm();
  for (const [name, value] of Object.entries(values)) {
    const f = form.getField(name);
    if (f instanceof PDFTextField) f.setText(String(value));
    else if (f instanceof PDFCheckBox) {
      if (value) f.check();
      else f.uncheck();
    } else if ((f instanceof PDFDropdown || f instanceof PDFOptionList || f instanceof PDFRadioGroup) && value) f.select(String(value));
  }
  if (flatten) form.flatten();
  return doc.save();
}
