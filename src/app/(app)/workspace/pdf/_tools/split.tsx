"use client";

import { Scissors } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { download, readFile, renamed } from "@/lib/pdf/browser";
import { extractPages, pageSizes, parseRanges, splitPdf } from "@/lib/pdf/edit";
import { FileDrop } from "../_components/file-drop";
import { useRun } from "../_components/use-run";
import { useThumbs } from "../_components/use-thumbs";
import { PickedFile } from "./picked-file";

export function SplitTool() {
  const t = useTranslations("pdf");
  const [file, setFile] = useState<File>();
  const [bytes, setBytes] = useState<Uint8Array>();
  const [ranges, setRanges] = useState("");
  const { thumbs } = useThumbs(bytes, 110);
  const { busy, run } = useRun();
  const [count, setCount] = useState(0);
  const groups = count ? parseRanges(ranges, count) : null;

  const extract = () => run(async () => download(await extractPages(bytes!, groups!.flat()), renamed(file!.name, "-pages")));
  const separate = (parts: number[][]) =>
    run(async () => {
      const files = await splitPdf(bytes!, parts);
      if (files.length === 1) return download(files[0], renamed(file!.name, "-part-1"));
      const JSZip = (await import("jszip")).default;
      const zip = new JSZip();
      files.forEach((f, i) => zip.file(renamed(file!.name, `-part-${i + 1}`), f));
      download(await zip.generateAsync({ type: "blob" }), renamed(file!.name, "-split", "zip"), "application/zip");
    });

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
          })
        }
      />
    );
  return (
    <div className="space-y-4">
      <PickedFile file={file} pages={count} onClear={() => (setFile(undefined), setBytes(undefined), setRanges(""))} />
      <div className="flex max-h-72 flex-wrap gap-3 overflow-y-auto rounded-lg border bg-muted/30 p-3">
        {thumbs.map((th, i) => (
          <figure key={i} className="w-[110px] text-center text-xs text-muted-foreground">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={th.url} alt={t("pageN", { n: i + 1 })} className="mb-1 w-full border bg-white" />
            {i + 1}
          </figure>
        ))}
      </div>
      <div className="grid max-w-md gap-1.5">
        <Label htmlFor="ranges">{t("split.ranges")}</Label>
        <Input id="ranges" placeholder="1-3, 5, 8-" value={ranges} onChange={(e) => setRanges(e.target.value)} />
        <p className="text-xs text-muted-foreground">{ranges && !groups ? <span className="text-destructive">{t("split.invalid", { count })}</span> : t("split.hint")}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button disabled={!groups || busy} onClick={extract}>
          <Scissors className="size-4" />
          {t("split.extract")}
        </Button>
        <Button variant="outline" disabled={!groups || busy} onClick={() => separate(groups!)}>
          {t("split.separate")}
        </Button>
        <Button variant="outline" disabled={!count || busy} onClick={() => separate(Array.from({ length: count }, (_, i) => [i]))}>
          {t("split.everyPage")}
        </Button>
      </div>
    </div>
  );
}
