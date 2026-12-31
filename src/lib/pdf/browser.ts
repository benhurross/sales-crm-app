"use client";

import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";
import type { PageImage } from "./edit";
import { textMatches, type RedactBox } from "./redact";
import type { TextPiece } from "./word";

/** The PDF reader loads only in the browser, with its worker beside it. */
async function pdfjs() {
  const lib = await import("pdfjs-dist");
  lib.GlobalWorkerOptions.workerSrc ||= new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  return lib;
}

/** An open PDF; `close` frees it and its worker. */
export type OpenPdf = PDFDocumentProxy & { close: () => Promise<void> };

export async function openPdf(bytes: Uint8Array): Promise<OpenPdf> {
  // the reader takes ownership of the bytes it is given, so give it a copy
  const task = (await pdfjs()).getDocument({ data: bytes.slice() });
  return Object.assign(await task.promise, { close: () => task.destroy() });
}

export const readFile = async (file: File) => new Uint8Array(await file.arrayBuffer());

/** A page drawn as an image, `width` pixels wide, as it is displayed (rotation applied), with any black boxes painted over it. */
export async function renderPage(
  doc: PDFDocumentProxy,
  index: number,
  width: number,
  type = "image/png",
  quality?: number,
  boxes: RedactBox[] = [],
): Promise<{ url: string; blob: Blob; width: number; height: number }> {
  const page = await doc.getPage(index + 1);
  const base = page.getViewport({ scale: 1 });
  const viewport = page.getViewport({ scale: width / base.width });
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  const ctx = canvas.getContext("2d")!;
  // a white page under transparent PDFs, which JPEG would otherwise turn black
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvas, viewport }).promise;
  ctx.fillStyle = "#000";
  for (const b of boxes) ctx.fillRect(b.x * canvas.width, b.y * canvas.height, b.w * canvas.width, b.h * canvas.height);
  const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), type, quality));
  page.cleanup();
  return {
    url: URL.createObjectURL(blob),
    blob,
    width: base.width,
    height: base.height,
  };
}

/** Each page as a JPEG, for the strong compression: `dpi` sets the sharpness, `quality` the JPEG quality. */
export async function pageImages(bytes: Uint8Array, dpi: number, quality: number, onPage?: (done: number, total: number) => void): Promise<PageImage[]> {
  const doc = await openPdf(bytes);
  const out: PageImage[] = [];
  for (let i = 0; i < doc.numPages; i++) {
    const size = (await doc.getPage(i + 1)).getViewport({ scale: 1 });
    const img = await renderPage(doc, i, (size.width / 72) * dpi, "image/jpeg", quality);
    URL.revokeObjectURL(img.url);
    out.push({
      jpg: new Uint8Array(await img.blob.arrayBuffer()),
      width: img.width,
      height: img.height,
    });
    onPage?.(i + 1, doc.numPages);
  }
  await doc.close();
  return out;
}

async function textPieces(page: PDFPageProxy): Promise<TextPiece[]> {
  const content = await page.getTextContent();
  return content.items.flatMap((item) =>
    "str" in item
      ? [
          {
            str: item.str,
            x: item.transform[4],
            y: item.transform[5],
            width: item.width,
            height: Math.abs(item.transform[3]) || item.height,
          },
        ]
      : [],
  );
}

/** Each page's text pieces, for PDF to Word. A scanned PDF has none. */
export async function pageText(bytes: Uint8Array): Promise<TextPiece[][]> {
  const doc = await openPdf(bytes);
  const pages: TextPiece[][] = [];
  for (let i = 0; i < doc.numPages; i++) pages.push(await textPieces(await doc.getPage(i + 1)));
  await doc.close();
  return pages;
}

/** A black box over every place `query` appears in the PDF's text. */
export async function findText(bytes: Uint8Array, query: string): Promise<RedactBox[]> {
  const doc = await openPdf(bytes);
  const boxes: RedactBox[] = [];
  // widths in a common sans-serif, close enough to place a match inside a line of text
  const ctx = document.createElement("canvas").getContext("2d")!;
  ctx.font = "100px Arial, Helvetica, sans-serif";
  const measure = (text: string) => ctx.measureText(text).width;
  for (let i = 0; i < doc.numPages; i++) {
    const page = await doc.getPage(i + 1);
    const viewport = page.getViewport({ scale: 1 });
    for (const rect of textMatches(await textPieces(page), query, measure)) {
      const [x0, y0] = viewport.convertToViewportPoint(rect[0], rect[1]);
      const [x1, y1] = viewport.convertToViewportPoint(rect[2], rect[3]);
      boxes.push({
        page: i,
        x: Math.min(x0, x1) / viewport.width,
        y: Math.min(y0, y1) / viewport.height,
        w: Math.abs(x1 - x0) / viewport.width,
        h: Math.abs(y1 - y0) / viewport.height,
      });
    }
  }
  await doc.close();
  return boxes;
}

/** Each page with black boxes drawn as an image with the boxes burnt in; null for a page without any. */
export async function redactedPages(bytes: Uint8Array, boxes: RedactBox[], dpi = 150): Promise<(PageImage | null)[]> {
  const doc = await openPdf(bytes);
  const out: (PageImage | null)[] = [];
  for (let i = 0; i < doc.numPages; i++) {
    const mine = boxes.filter((b) => b.page === i);
    if (!mine.length) {
      out.push(null);
      continue;
    }
    const size = (await doc.getPage(i + 1)).getViewport({ scale: 1 });
    const img = await renderPage(doc, i, (size.width / 72) * dpi, "image/jpeg", 0.9, mine);
    URL.revokeObjectURL(img.url);
    out.push({ jpg: new Uint8Array(await img.blob.arrayBuffer()), width: img.width, height: img.height });
  }
  await doc.close();
  return out;
}

/** Saves bytes or a blob as a file in the user's downloads. */
export function download(data: Uint8Array | Blob, name: string, type = "application/pdf") {
  const blob = data instanceof Blob ? data : new Blob([data.slice()], { type });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), {
    href: url,
    download: name,
  });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** A file name with a new ending: "Quote.pdf" with "-signed" is "Quote-signed.pdf". */
export const renamed = (name: string, suffix: string, ext = "pdf") => `${name.replace(/\.[^.]+$/, "")}${suffix}.${ext}`;

const canvasPng = (canvas: HTMLCanvasElement) => new Promise<Uint8Array>((resolve) => canvas.toBlob(async (b) => resolve(new Uint8Array(await b!.arrayBuffer())), "image/png"));

/** Any image the browser can show, as PNG or JPG bytes for the PDF. */
export async function imageBytes(file: File): Promise<{ bytes: Uint8Array; type: "jpg" | "png" }> {
  if (file.type === "image/jpeg") return { bytes: await readFile(file), type: "jpg" };
  if (file.type === "image/png") return { bytes: await readFile(file), type: "png" };
  const bitmap = await createImageBitmap(file);
  const canvas = Object.assign(document.createElement("canvas"), {
    width: bitmap.width,
    height: bitmap.height,
  });
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0);
  return { bytes: await canvasPng(canvas), type: "png" };
}

/** Text drawn as a transparent PNG, for text a standard PDF font cannot write, such as Arabic or a typed signature. */
export async function textPng(text: string, font: string, color = "#111"): Promise<{ png: Uint8Array; aspect: number; width: number }> {
  const scale = 4;
  const lines = text.split("\n");
  const measure = document.createElement("canvas").getContext("2d")!;
  measure.font = font;
  const size = Number(/(\d+)px/.exec(font)?.[1] ?? 16);
  const width = Math.ceil(Math.max(...lines.map((l) => measure.measureText(l).width))) + 8;
  const height = Math.ceil(lines.length * size * 1.3) + 8;
  const canvas = Object.assign(document.createElement("canvas"), {
    width: width * scale,
    height: height * scale,
  });
  const ctx = canvas.getContext("2d")!;
  ctx.scale(scale, scale);
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textBaseline = "top";
  lines.forEach((l, i) => ctx.fillText(l, 4, 4 + i * size * 1.3));
  // width in CSS pixels, which is points when the font size is given in points
  return { png: await canvasPng(canvas), aspect: width / height, width };
}

/** A drawn signature, trimmed to its ink. */
export async function trimmedPng(canvas: HTMLCanvasElement): Promise<{ png: Uint8Array; aspect: number } | undefined> {
  const ctx = canvas.getContext("2d")!;
  const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  let [x0, y0, x1, y1] = [width, height, -1, -1];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      if (data[(y * width + x) * 4 + 3] > 0) {
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
      }
  if (x1 < 0) return undefined;
  const pad = 6;
  const out = Object.assign(document.createElement("canvas"), {
    width: x1 - x0 + 2 * pad,
    height: y1 - y0 + 2 * pad,
  });
  out.getContext("2d")!.drawImage(canvas, x0 - pad, y0 - pad, out.width, out.height, 0, 0, out.width, out.height);
  return { png: await canvasPng(out), aspect: out.width / out.height };
}
