"use client";

import { ArrowDown, ArrowUp, FileIcon, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

export const fileSize = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

/** Picked files in order, each movable up or down, or removable. */
export function FileList({ files, onChange }: { files: File[]; onChange: (files: File[]) => void }) {
  const t = useTranslations("pdf");
  const move = (i: number, by: number) => {
    const next = [...files];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    onChange(next);
  };
  return (
    <ol className="divide-y rounded-lg border">
      {files.map((f, i) => (
        <li key={`${f.name}-${i}`} className="flex items-center gap-3 px-3 py-2 text-sm">
          <span className="w-5 text-muted-foreground tabular-nums">{i + 1}</span>
          <FileIcon className="size-4 shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1 truncate">{f.name}</span>
          <span className="text-xs text-muted-foreground">{fileSize(f.size)}</span>
          <Button variant="ghost" size="icon" className="size-7" aria-label={t("moveUp")} disabled={i === 0} onClick={() => move(i, -1)}>
            <ArrowUp className="size-4" />
          </Button>
          <Button variant="ghost" size="icon" className="size-7" aria-label={t("moveDown")} disabled={i === files.length - 1} onClick={() => move(i, 1)}>
            <ArrowDown className="size-4" />
          </Button>
          <Button variant="ghost" size="icon" className="size-7" aria-label={t("remove")} onClick={() => onChange(files.filter((_, j) => j !== i))}>
            <X className="size-4" />
          </Button>
        </li>
      ))}
    </ol>
  );
}
