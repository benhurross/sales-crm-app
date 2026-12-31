"use client";

import { Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { cn } from "@/lib/utils";

/** Pick files by clicking or by dropping them here. */
export function FileDrop({ accept, multiple, onFiles, label }: { accept: string; multiple?: boolean; onFiles: (files: File[]) => void; label?: string }) {
  const t = useTranslations("pdf");
  const [over, setOver] = useState(false);
  const types = accept.split(",").map((a) => a.trim());
  const take = (list: FileList | null) => {
    const files = [...(list ?? [])].filter((f) =>
      types.some((a) => (a.startsWith(".") ? f.name.toLowerCase().endsWith(a) : a.endsWith("/*") ? f.type.startsWith(a.slice(0, -1)) : f.type === a)),
    );
    if (files.length) onFiles(multiple ? files : files.slice(0, 1));
  };
  return (
    <label
      className={cn(
        "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-8 text-center transition-colors hover:bg-accent/40",
        over && "border-primary bg-primary/5",
      )}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        take(e.dataTransfer.files);
      }}
    >
      <Upload className="size-6 text-muted-foreground" />
      <span className="text-sm font-medium">{label ?? (multiple ? t("chooseFiles") : t("chooseFile"))}</span>
      <span className="text-xs text-muted-foreground">{t(multiple ? "orDropMany" : "orDrop")}</span>
      <input
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        onChange={(e) => {
          take(e.target.files);
          e.target.value = "";
        }}
      />
    </label>
  );
}
