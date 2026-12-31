"use client";

import { textPng } from "@/lib/pdf/browser";
import { addMarks, pageSizes, type Mark } from "@/lib/pdf/edit";
import type { EditorMark } from "./page-editor";

/** Characters the standard PDF font can write; anything else, such as Arabic, goes on the page as an image. */
const LATIN = /^[\u0000-\u00ff\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u20ac]*$/;

/** Writes the editor's marks into the PDF, skipping empty text. */
export async function saveMarks(bytes: Uint8Array, marks: EditorMark[]): Promise<Uint8Array> {
  const sizes = await pageSizes(bytes);
  const out: Mark[] = [];
  for (const m of marks) {
    if (m.kind === "image")
      out.push({
        kind: "image",
        page: m.page,
        x: m.x,
        y: m.y,
        width: m.width,
        png: m.png,
        aspect: m.aspect,
      });
    else if (!m.text.trim()) continue;
    else if (LATIN.test(m.text))
      out.push({
        kind: "text",
        page: m.page,
        x: m.x,
        y: m.y,
        text: m.text,
        size: m.size,
      });
    else {
      const img = await textPng(m.text, `${m.size}px "IBM Plex Sans Arabic", Helvetica, Arial, sans-serif`, "#000");
      out.push({
        kind: "image",
        page: m.page,
        x: m.x,
        y: m.y,
        width: img.width / sizes[m.page].width,
        png: img.png,
        aspect: img.aspect,
      });
    }
  }
  return addMarks(bytes, out);
}
