"use client";

import { Merge } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { download, readFile } from "@/lib/pdf/browser";
import { mergePdfs } from "@/lib/pdf/edit";
import { FileDrop } from "../_components/file-drop";
import { FileList } from "../_components/file-list";
import { useRun } from "../_components/use-run";

export function MergeTool() {
  const t = useTranslations("pdf");
  const [files, setFiles] = useState<File[]>([]);
  const { busy, run } = useRun();
  return (
    <div className="space-y-4">
      <FileDrop accept="application/pdf,.pdf" multiple onFiles={(f) => setFiles((x) => [...x, ...f])} label={files.length ? t("addMore") : undefined} />
      {files.length > 0 && <FileList files={files} onChange={setFiles} />}
      <Button disabled={files.length < 2 || busy} onClick={() => run(async () => download(await mergePdfs(await Promise.all(files.map(readFile))), "merged.pdf"))}>
        <Merge className="size-4" />
        {t("merge.action")}
      </Button>
    </div>
  );
}
