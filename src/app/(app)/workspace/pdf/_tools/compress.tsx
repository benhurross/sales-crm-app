"use client";

import { Download, Minimize2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { download, pageImages, readFile, renamed } from "@/lib/pdf/browser";
import { compressLossless, pdfFromPageImages } from "@/lib/pdf/edit";
import { cn } from "@/lib/utils";
import { FileDrop } from "../_components/file-drop";
import { fileSize } from "../_components/file-list";
import { useRun } from "../_components/use-run";
import { PickedFile } from "./picked-file";

/** Light keeps everything; the others redraw each page as a JPEG, which suits scans but makes text unselectable. */
const LEVELS = {
  light: null,
  medium: { dpi: 130, quality: 0.72 },
  strong: { dpi: 90, quality: 0.55 },
} as const;
type Level = keyof typeof LEVELS;

export function CompressTool() {
  const t = useTranslations("pdf");
  const [file, setFile] = useState<File>();
  const [level, setLevel] = useState<Level>("light");
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<Uint8Array>();
  const { busy, run } = useRun();

  if (!file) return <FileDrop accept="application/pdf,.pdf" onFiles={([f]) => setFile(f)} />;
  const compress = () =>
    run(async () => {
      setResult(undefined);
      setProgress(0);
      const bytes = await readFile(file);
      const opts = LEVELS[level];
      setResult(opts ? await pdfFromPageImages(await pageImages(bytes, opts.dpi, opts.quality, (d, n) => setProgress((d / n) * 100))) : await compressLossless(bytes));
    });
  const saved = result ? 1 - result.length / file.size : 0;

  return (
    <div className="space-y-4">
      <PickedFile file={file} onClear={() => (setFile(undefined), setResult(undefined))} />
      <div role="radiogroup" className="grid gap-2 sm:grid-cols-3">
        {(Object.keys(LEVELS) as Level[]).map((key) => (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={level === key}
            onClick={() => (setLevel(key), setResult(undefined))}
            className={cn("rounded-lg border p-3 text-start transition-colors hover:bg-accent/50", level === key && "border-primary bg-primary/5")}
          >
            <div className="font-medium">{t(`compress.${key}`)}</div>
            <div className="text-xs text-muted-foreground">{t(`compress.${key}Hint`)}</div>
          </button>
        ))}
      </div>
      <Button disabled={busy} onClick={compress}>
        <Minimize2 className="size-4" />
        {t("compress.action")}
      </Button>
      {busy && LEVELS[level] && <Progress value={progress} className="max-w-sm" />}
      {result && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-muted/30 p-3 text-sm">
          <span>
            {fileSize(file.size)} → <strong>{fileSize(result.length)}</strong>
          </span>
          {saved > 0.01 ? (
            <>
              <span className="text-emerald-600 dark:text-emerald-400">{t("compress.saved", { percent: Math.round(saved * 100) })}</span>
              <Button size="sm" onClick={() => download(result, renamed(file.name, "-compressed"))}>
                <Download className="size-4" />
                {t("download")}
              </Button>
            </>
          ) : (
            <span className="text-muted-foreground">{t("compress.notSmaller")}</span>
          )}
        </div>
      )}
    </div>
  );
}
