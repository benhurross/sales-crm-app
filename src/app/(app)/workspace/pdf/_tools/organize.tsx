"use client";

import { ArrowLeft, ArrowRight, RotateCcw, RotateCw, Save, Trash2, Undo2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { download, readFile, renamed } from "@/lib/pdf/browser";
import { organizePdf, pageSizes, type PageEdit } from "@/lib/pdf/edit";
import { cn } from "@/lib/utils";
import { FileDrop } from "../_components/file-drop";
import { useRun } from "../_components/use-run";
import { useThumbs } from "../_components/use-thumbs";
import { PickedFile } from "./picked-file";

export function OrganizeTool() {
  const t = useTranslations("pdf");
  const [file, setFile] = useState<File>();
  const [bytes, setBytes] = useState<Uint8Array>();
  const { thumbs } = useThumbs(bytes, 150);
  const [order, setOrder] = useState<PageEdit[] | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);
  const [count, setCount] = useState(0);
  const { busy, run } = useRun();
  // the pages as first loaded, until the user changes something
  const pages = order ?? Array.from({ length: count }, (_, index) => ({ index, rotation: 0 }));
  const changed = order !== null;

  const set = (next: PageEdit[]) => setOrder(next);
  const move = (from: number, to: number) => {
    const next = [...pages];
    next.splice(to, 0, ...next.splice(from, 1));
    set(next);
  };
  const turn = (i: number, by: number) => set(pages.map((p, j) => (j === i ? { ...p, rotation: p.rotation + by } : p)));

  if (!file || !bytes)
    return (
      <FileDrop
        accept="application/pdf,.pdf"
        onFiles={([f]) =>
          run(async () => {
            const b = await readFile(f);
            setCount((await pageSizes(b)).length);
            setFile(f);
            setBytes(b);
            setOrder(null);
          })
        }
      />
    );
  return (
    <div className="space-y-4">
      <PickedFile file={file} pages={count} onClear={() => (setFile(undefined), setBytes(undefined), setOrder(null))} />
      <p className="text-xs text-muted-foreground">{t("organize.hint")}</p>
      <div className="flex flex-wrap gap-4 rounded-lg border bg-muted/30 p-4">
        {pages.map((p, i) => {
          const th = thumbs[p.index];
          return (
            <div
              key={`${p.index}-${i}`}
              draggable
              onDragStart={() => setDragging(i)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => dragging !== null && dragging !== i && move(dragging, i)}
              onDragEnd={() => setDragging(null)}
              className={cn("group w-[150px] space-y-1.5 rounded-md p-1.5", dragging === i && "opacity-40")}
            >
              <div className="grid aspect-[3/4] place-items-center overflow-hidden rounded">
                {th && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={th.url}
                    alt={t("pageN", { n: p.index + 1 })}
                    className="max-h-full max-w-full bg-white shadow transition-transform"
                    style={{ transform: `rotate(${p.rotation}deg) scale(${(p.rotation / 90) % 2 ? Math.min(th.width / th.height, th.height / th.width) : 1})` }}
                  />
                )}
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{p.index + 1}</span>
                <div className="flex">
                  <Button variant="ghost" size="icon" className="size-6" aria-label={t("organize.earlier")} disabled={i === 0} onClick={() => move(i, i - 1)}>
                    <ArrowLeft className="size-3.5 rtl:rotate-180" />
                  </Button>
                  <Button variant="ghost" size="icon" className="size-6" aria-label={t("organize.rotateLeft")} onClick={() => turn(i, -90)}>
                    <RotateCcw className="size-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="size-6" aria-label={t("organize.rotateRight")} onClick={() => turn(i, 90)}>
                    <RotateCw className="size-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-6"
                    aria-label={t("organize.delete")}
                    disabled={pages.length === 1}
                    onClick={() => set(pages.filter((_, j) => j !== i))}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="size-6" aria-label={t("organize.later")} disabled={i === pages.length - 1} onClick={() => move(i, i + 1)}>
                    <ArrowRight className="size-3.5 rtl:rotate-180" />
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex gap-2">
        <Button disabled={!changed || busy} onClick={() => run(async () => download(await organizePdf(bytes, pages), renamed(file.name, "-organized")))}>
          <Save className="size-4" />
          {t("organize.save")}
        </Button>
        <Button variant="outline" disabled={!changed} onClick={() => setOrder(null)}>
          <Undo2 className="size-4" />
          {t("organize.reset")}
        </Button>
      </div>
    </div>
  );
}
