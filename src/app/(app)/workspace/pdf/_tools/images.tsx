"use client";

import { FileImage } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { download, imageBytes } from "@/lib/pdf/browser";
import { imagesToPdf } from "@/lib/pdf/edit";
import { FileDrop } from "../_components/file-drop";
import { FileList } from "../_components/file-list";
import { useRun } from "../_components/use-run";

export function ImagesTool() {
  const t = useTranslations("pdf");
  const [files, setFiles] = useState<File[]>([]);
  const [layout, setLayout] = useState<"a4" | "image">("a4");
  const { busy, run } = useRun();
  return (
    <div className="space-y-4">
      <FileDrop accept="image/*" multiple onFiles={(f) => setFiles((x) => [...x, ...f])} label={files.length ? t("addMore") : t("images.choose")} />
      {files.length > 0 && <FileList files={files} onChange={setFiles} />}
      <div className="grid max-w-xs gap-1.5">
        <Label>{t("images.pageSize")}</Label>
        <Select value={layout} onValueChange={(v) => setLayout(v as typeof layout)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="a4">{t("images.a4")}</SelectItem>
            <SelectItem value="image">{t("images.imageSize")}</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Button disabled={!files.length || busy} onClick={() => run(async () => download(await imagesToPdf(await Promise.all(files.map(imageBytes)), layout), "images.pdf"))}>
        <FileImage className="size-4" />
        {t("images.action")}
      </Button>
    </div>
  );
}
