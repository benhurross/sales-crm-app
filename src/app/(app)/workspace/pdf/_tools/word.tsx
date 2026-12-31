"use client";

import { FileType2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { download, pageText, readFile, renamed } from "@/lib/pdf/browser";
import { pageParagraphs, wordDocument } from "@/lib/pdf/word";
import { FileDrop } from "../_components/file-drop";
import { useRun } from "../_components/use-run";
import { PickedFile } from "./picked-file";

export function WordTool() {
  const t = useTranslations("pdf");
  const [file, setFile] = useState<File>();
  const { busy, run } = useRun();
  if (!file) return <FileDrop accept="application/pdf,.pdf" onFiles={([f]) => setFile(f)} />;
  const convert = () =>
    run(async () => {
      const pages = (await pageText(await readFile(file))).map(pageParagraphs);
      if (!pages.some((p) => p.length)) return void toast.error(t("word.noText"));
      download(await wordDocument(pages), renamed(file.name, "", "docx"), "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    });
  return (
    <div className="space-y-4">
      <PickedFile file={file} onClear={() => setFile(undefined)} />
      <p className="text-sm text-muted-foreground">{t("word.note")}</p>
      <Button disabled={busy} onClick={convert}>
        <FileType2 className="size-4" />
        {t("word.action")}
      </Button>
    </div>
  );
}
