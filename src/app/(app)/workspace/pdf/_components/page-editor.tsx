"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Button } from "@/components/ui/button";
import { openPdf, renderPage } from "@/lib/pdf/browser";
import type { Mark } from "@/lib/pdf/edit";
import { cn } from "@/lib/utils";

/** A mark being placed in the editor; an image mark carries a preview URL. */
export type EditorMark = Mark & { id: string; url?: string };

/** What a click on the page adds: text, or the signature image; null adds nothing. */
export type NewMark =
  | { kind: "text"; size: number }
  | {
      kind: "image";
      png: Uint8Array;
      aspect: number;
      url: string;
      width: number;
    }
  | null;

/**
 * Shows one page at a time. A click adds the next mark where it lands; marks can be dragged, edited and removed.
 * Positions are kept as fractions of the page, so they hold at any screen size.
 */
export function PageEditor({
  bytes,
  marks,
  onChange,
  next,
  selected,
  onSelect,
}: {
  bytes: Uint8Array;
  marks: EditorMark[];
  onChange: (marks: EditorMark[]) => void;
  next: NewMark;
  selected: string | null;
  onSelect: (id: string | null) => void;
}) {
  const t = useTranslations("pdf");
  const [page, setPage] = useState(0);
  const [count, setCount] = useState(0);
  const [image, setImage] = useState<{
    url: string;
    width: number;
    height: number;
  }>();
  const box = useRef<HTMLDivElement>(null);
  const [boxWidth, setBoxWidth] = useState(0);
  const drag = useRef<{ id: string; dx: number; dy: number } | null>(null);

  useEffect(() => {
    let url: string | undefined;
    let stop = false;
    (async () => {
      const doc = await openPdf(bytes);
      setCount(doc.numPages);
      const img = await renderPage(doc, page, 1400);
      await doc.close();
      url = img.url;
      if (stop) URL.revokeObjectURL(img.url);
      else setImage(img);
    })();
    return () => {
      stop = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [bytes, page]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setBoxWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, [image]);

  // screen pixels per PDF point
  const scale = image ? boxWidth / image.width : 1;
  const update = (id: string, patch: Partial<EditorMark>) => onChange(marks.map((m) => (m.id === id ? ({ ...m, ...patch } as EditorMark) : m)));

  const place = (e: PointerEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget || !next) return onSelect(null);
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    const id = crypto.randomUUID();
    const mark: EditorMark =
      next.kind === "text"
        ? {
            id,
            kind: "text",
            page,
            x,
            y: Math.max(0, y - (next.size * scale * 0.6) / r.height),
            text: "",
            size: next.size,
          }
        : {
            id,
            kind: "image",
            page,
            x,
            y,
            png: next.png,
            aspect: next.aspect,
            url: next.url,
            width: next.width,
          };
    onChange([...marks, mark]);
    onSelect(id);
  };

  const startDrag = (e: PointerEvent, m: EditorMark) => {
    const r = box.current!.getBoundingClientRect();
    drag.current = {
      id: m.id,
      dx: (e.clientX - r.left) / r.width - m.x,
      dy: (e.clientY - r.top) / r.height - m.y,
    };
    (e.target as Element).setPointerCapture(e.pointerId);
    onSelect(m.id);
  };
  const moveDrag = (e: PointerEvent) => {
    if (!drag.current) return;
    const r = box.current!.getBoundingClientRect();
    const clamp = (v: number) => Math.min(Math.max(v, 0), 0.98);
    update(drag.current.id, {
      x: clamp((e.clientX - r.left) / r.width - drag.current.dx),
      y: clamp((e.clientY - r.top) / r.height - drag.current.dy),
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-center gap-2 text-sm">
        <Button variant="outline" size="icon" aria-label={t("previousPage")} disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
          <ChevronLeft className="size-4 rtl:rotate-180" />
        </Button>
        <span>{t("pageOf", { page: page + 1, count: count || 1 })}</span>
        <Button variant="outline" size="icon" aria-label={t("nextPage")} disabled={page >= count - 1} onClick={() => setPage((p) => p + 1)}>
          <ChevronRight className="size-4 rtl:rotate-180" />
        </Button>
      </div>
      {image && (
        <div
          ref={box}
          dir="ltr"
          data-testid="pdf-page"
          className={cn("relative mx-auto w-full max-w-3xl touch-none border bg-white shadow-sm select-none", next && "cursor-crosshair")}
          style={{
            aspectRatio: `${image.width} / ${image.height}`,
            backgroundImage: `url(${image.url})`,
            backgroundSize: "100% 100%",
          }}
          onPointerDown={place}
          onPointerMove={moveDrag}
          onPointerUp={() => (drag.current = null)}
        >
          {marks
            .filter((m) => m.page === page)
            .map((m) => (
              <div
                key={m.id}
                className={cn(
                  "group absolute rounded-sm outline-1 outline-transparent",
                  m.id === selected ? "outline-primary outline-dashed" : "hover:outline-primary/50 hover:outline-dashed",
                )}
                style={{
                  left: `${m.x * 100}%`,
                  top: `${m.y * 100}%`,
                  width: m.kind === "image" ? `${m.width * 100}%` : undefined,
                }}
                onPointerDown={(e) => {
                  if (m.kind === "image") startDrag(e, m);
                  else onSelect(m.id);
                }}
              >
                {m.kind === "text" ? (
                  <div className="relative">
                    <span
                      aria-label={t("move")}
                      className="absolute inset-y-0 -left-2 w-1.5 cursor-move rounded-sm bg-primary/40 opacity-0 group-hover:opacity-100"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        startDrag(e, m);
                      }}
                    />
                    <textarea
                      dir="auto"
                      autoFocus={m.id === selected && !m.text}
                      value={m.text}
                      rows={m.text.split("\n").length}
                      placeholder={t("typeHere")}
                      aria-label={t("text")}
                      onChange={(e) => update(m.id, { text: e.target.value })}
                      className="block resize-none overflow-hidden bg-transparent p-0 leading-[1.2] text-black outline-none placeholder:text-black/40"
                      style={{
                        fontSize: m.size * scale,
                        fontFamily: "Helvetica, Arial, sans-serif",
                        width: `${Math.max(6, ...m.text.split("\n").map((l) => l.length + 1))}ch`,
                      }}
                    />
                  </div>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={m.url} alt={t("signature")} draggable={false} className="w-full cursor-move" />
                )}
                <button
                  type="button"
                  aria-label={t("remove")}
                  className="absolute -top-2.5 -right-2.5 hidden size-5 place-items-center rounded-full bg-destructive text-white group-hover:grid"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => onChange(marks.filter((x) => x.id !== m.id))}
                >
                  <X className="size-3" />
                </button>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
