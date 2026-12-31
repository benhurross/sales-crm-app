"use client";

import { useEffect, useState } from "react";
import { openPdf, renderPage } from "@/lib/pdf/browser";

export interface Thumb {
  url: string;
  /** The page's displayed size in points. */
  width: number;
  height: number;
}

/** Every page of a PDF drawn as a small image, filled in page by page. */
export function useThumbs(bytes: Uint8Array | undefined, width = 160) {
  const [thumbs, setThumbs] = useState<Thumb[]>([]);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!bytes) return;
    let stop = false;
    const urls: string[] = [];
    (async () => {
      try {
        const doc = await openPdf(bytes);
        for (let i = 0; i < doc.numPages && !stop; i++) {
          const img = await renderPage(doc, i, width);
          urls.push(img.url);
          if (!stop) setThumbs((t) => [...t, { url: img.url, width: img.width, height: img.height }]);
        }
        await doc.close();
      } catch {
        if (!stop) setError(true);
      }
    })();
    return () => {
      stop = true;
      urls.forEach(URL.revokeObjectURL);
      setThumbs([]);
      setError(false);
    };
  }, [bytes, width]);
  return { thumbs, error };
}
