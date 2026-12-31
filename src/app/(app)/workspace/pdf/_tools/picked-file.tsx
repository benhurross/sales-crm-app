"use client";

import { FileIcon, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { fileSize } from "../_components/file-list";

/** The file a tool is working on, with a way to pick another. */
export function PickedFile({ file, pages, onClear }: { file: File; pages?: number; onClear: () => void }) {
  const t = useTranslations("pdf");
  return (
    <div className="flex items-center gap-3 rounded-lg border px-3 py-2 text-sm">
      <FileIcon className="size-4 shrink-0 text-muted-foreground" />
      <span className="min-w-0 flex-1 truncate font-medium">{file.name}</span>
      <span className="text-xs text-muted-foreground">
        {fileSize(file.size)}
        {pages ? ` · ${t("pages", { count: pages })}` : ""}
      </span>
      <Button variant="ghost" size="sm" onClick={onClear}>
        <X className="size-4" />
        {t("otherFile")}
      </Button>
    </div>
  );
}
