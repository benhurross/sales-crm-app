"use client";

import { Hash } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { download, readFile, renamed } from "@/lib/pdf/browser";
import { stampPdf, type StampOptions } from "@/lib/pdf/edit";
import { FileDrop } from "../_components/file-drop";
import { useRun } from "../_components/use-run";
import { PickedFile } from "./picked-file";

export function StampTool() {
  const t = useTranslations("pdf");
  const [file, setFile] = useState<File>();
  const [numbers, setNumbers] = useState(true);
  const [position, setPosition] = useState<"bottom-center" | "bottom-right">("bottom-center");
  const [format, setFormat] = useState<"n" | "n-of-total">("n-of-total");
  const [start, setStart] = useState("1");
  const [watermark, setWatermark] = useState(false);
  const [text, setText] = useState("CONFIDENTIAL");
  const [opacity, setOpacity] = useState("20");
  const { busy, run } = useRun();

  if (!file) return <FileDrop accept="application/pdf,.pdf" onFiles={([f]) => setFile(f)} />;
  const apply = () =>
    run(async () => {
      const opts: StampOptions = {
        numbers: numbers ? { position, format, start: Math.max(1, Number(start) || 1) } : undefined,
        watermark: watermark ? { text: text.trim(), opacity: Number(opacity) / 100 } : undefined,
      };
      download(await stampPdf(await readFile(file), opts), renamed(file.name, watermark ? "-marked" : "-numbered"));
    });
  return (
    <div className="space-y-5">
      <PickedFile file={file} onClear={() => setFile(undefined)} />
      <div className="grid gap-3 rounded-lg border p-4">
        <label className="flex items-center gap-2 font-medium">
          <Checkbox checked={numbers} onCheckedChange={(v) => setNumbers(v === true)} />
          {t("stamp.numbers")}
        </label>
        {numbers && (
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="grid gap-1.5">
              <Label>{t("stamp.position")}</Label>
              <Select value={position} onValueChange={(v) => setPosition(v as typeof position)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bottom-center">{t("stamp.bottomCenter")}</SelectItem>
                  <SelectItem value="bottom-right">{t("stamp.bottomRight")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label>{t("stamp.format")}</Label>
              <Select value={format} onValueChange={(v) => setFormat(v as typeof format)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="n">1, 2, 3</SelectItem>
                  <SelectItem value="n-of-total">1 / 10</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="start">{t("stamp.start")}</Label>
              <Input id="start" type="number" min={1} value={start} onChange={(e) => setStart(e.target.value)} />
            </div>
          </div>
        )}
      </div>
      <div className="grid gap-3 rounded-lg border p-4">
        <label className="flex items-center gap-2 font-medium">
          <Checkbox checked={watermark} onCheckedChange={(v) => setWatermark(v === true)} />
          {t("stamp.watermark")}
        </label>
        {watermark && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="wm">{t("stamp.text")}</Label>
              <Input id="wm" value={text} onChange={(e) => setText(e.target.value)} />
              <p className="text-xs text-muted-foreground">{t("stamp.latinHint")}</p>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="opacity">{t("stamp.opacity", { value: opacity })}</Label>
              <input id="opacity" type="range" min={5} max={60} value={opacity} onChange={(e) => setOpacity(e.target.value)} className="accent-primary" />
            </div>
          </div>
        )}
      </div>
      <Button disabled={(!numbers && !(watermark && text.trim())) || busy} onClick={apply}>
        <Hash className="size-4" />
        {t("stamp.action")}
      </Button>
    </div>
  );
}
