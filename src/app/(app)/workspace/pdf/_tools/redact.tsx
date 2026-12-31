"use client";

import { ChevronLeft, ChevronRight, EyeOff, Search, Trash2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { download, findText, openPdf, readFile, redactedPages, renamed, renderPage } from "@/lib/pdf/browser";
import { redactPdf } from "@/lib/pdf/edit";
import type { RedactBox } from "@/lib/pdf/redact";
import { FileDrop } from "../_components/file-drop";
import { useRun } from "../_components/use-run";
import { PickedFile } from "./picked-file";

type Box = RedactBox & { id: string };
const withIds = (boxes: RedactBox[]): Box[] => boxes.map((b) => ({ ...b, id: crypto.randomUUID() }));

export function RedactTool() {
  const t = useTranslations("pdf");
  const [file, setFile] = useState<File>();
  const [bytes, setBytes] = useState<Uint8Array>();
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [page, setPage] = useState(0);
  const [query, setQuery] = useState("");
  const { busy, run } = useRun();

  if (!file || !bytes)
    return (
      <FileDrop
        accept="application/pdf,.pdf"
        onFiles={([f]) =>
          run(async () => {
            setBytes(await readFile(f));
            setFile(f);
            setBoxes([]);
            setPage(0);
          })
        }
      />
    );

  const find = () =>
    run(async () => {
      const found = await findText(bytes, query);
      if (!found.length) return void toast.error(t("redact.notFound"));
      setBoxes([...boxes, ...withIds(found)]);
      setPage(found[0].page);
      toast.success(t("redact.found", { count: found.length }));
    });
  const pages = new Set(boxes.map((b) => b.page)).size;

  return (
    <div className="space-y-4">
      <PickedFile file={file} onClear={() => (setFile(undefined), setBytes(undefined))} />
      <p className="text-sm text-muted-foreground">{t("redact.hint")}</p>
      <form
        className="flex max-w-lg gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (query.trim()) find();
        }}
      >
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("redact.findPlaceholder")} aria-label={t("redact.find")} dir="auto" />
        <Button type="submit" variant="outline" disabled={busy || !query.trim()}>
          <Search className="size-4" />
          {t("redact.findAction")}
        </Button>
      </form>
      <RedactEditor bytes={bytes} boxes={boxes} onChange={setBoxes} page={page} onPage={setPage} />
      <div className="flex flex-wrap items-center gap-3">
        <Button
          disabled={!boxes.length || busy}
          onClick={() => run(async () => download(await redactPdf(bytes, await redactedPages(bytes, boxes)), renamed(file.name, "-redacted")))}
        >
          <EyeOff className="size-4" />
          {t("redact.save")}
        </Button>
        {boxes.length > 0 && (
          <>
            <span className="text-sm text-muted-foreground">{t("redact.boxes", { count: boxes.length, pages })}</span>
            <Button variant="ghost" size="sm" onClick={() => setBoxes([])}>
              <Trash2 className="size-4" />
              {t("redact.clear")}
            </Button>
          </>
        )}
      </div>
      <p className="text-xs text-muted-foreground">{t("redact.note")}</p>
    </div>
  );
}

/** One page at a time; drag on the page to draw a black box. Boxes are kept as fractions of the page. */
function RedactEditor({
  bytes,
  boxes,
  onChange,
  page,
  onPage,
}: {
  bytes: Uint8Array;
  boxes: Box[];
  onChange: (boxes: Box[]) => void;
  page: number;
  onPage: (page: number) => void;
}) {
  const t = useTranslations("pdf");
  const [count, setCount] = useState(0);
  const [image, setImage] = useState<{ url: string; width: number; height: number }>();
  const [draft, setDraft] = useState<RedactBox | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);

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

  const at = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const clamp = (v: number) => Math.min(Math.max(v, 0), 1);
    return { x: clamp((e.clientX - r.left) / r.width), y: clamp((e.clientY - r.top) / r.height) };
  };
  const span = (a: { x: number; y: number }, b: { x: number; y: number }): RedactBox => ({
    page,
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    w: Math.abs(a.x - b.x),
    h: Math.abs(a.y - b.y),
  });

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-center gap-2 text-sm">
        <Button variant="outline" size="icon" aria-label={t("previousPage")} disabled={page === 0} onClick={() => onPage(page - 1)}>
          <ChevronLeft className="size-4 rtl:rotate-180" />
        </Button>
        <span>{t("pageOf", { page: page + 1, count: count || 1 })}</span>
        <Button variant="outline" size="icon" aria-label={t("nextPage")} disabled={page >= count - 1} onClick={() => onPage(page + 1)}>
          <ChevronRight className="size-4 rtl:rotate-180" />
        </Button>
      </div>
      {image && (
        <div
          dir="ltr"
          data-testid="pdf-page"
          className="relative mx-auto w-full max-w-3xl cursor-crosshair touch-none border bg-white shadow-sm select-none"
          style={{ aspectRatio: `${image.width} / ${image.height}`, backgroundImage: `url(${image.url})`, backgroundSize: "100% 100%" }}
          onPointerDown={(e) => {
            if (e.target !== e.currentTarget) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            start.current = at(e);
          }}
          onPointerMove={(e) => start.current && setDraft(span(start.current, at(e)))}
          onPointerUp={(e) => {
            if (!start.current) return;
            const box = span(start.current, at(e));
            start.current = null;
            setDraft(null);
            if (box.w > 0.005 && box.h > 0.003) onChange([...boxes, { ...box, id: crypto.randomUUID() }]);
          }}
        >
          {[...boxes.filter((b) => b.page === page), ...(draft ? [{ ...draft, id: "draft" }] : [])].map((b) => (
            <div
              key={b.id}
              className="group absolute bg-black/85"
              style={{ left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%` }}
            >
              {b.id !== "draft" && (
                <button
                  type="button"
                  aria-label={t("remove")}
                  className="absolute -top-2.5 -right-2.5 hidden size-5 place-items-center rounded-full bg-destructive text-white group-hover:grid"
                  onClick={() => onChange(boxes.filter((x) => x.id !== b.id))}
                >
                  <X className="size-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
