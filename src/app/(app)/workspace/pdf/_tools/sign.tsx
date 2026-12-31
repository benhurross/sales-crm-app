"use client";

import { Eraser, PenLine, Save } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { download, readFile, renamed, textPng, trimmedPng } from "@/lib/pdf/browser";
import { cn } from "@/lib/utils";
import { FileDrop } from "../_components/file-drop";
import { PageEditor, type EditorMark, type NewMark } from "../_components/page-editor";
import { saveMarks } from "../_components/save-marks";
import { useRun } from "../_components/use-run";
import { PickedFile } from "./picked-file";

const INKS = { black: "#111111", blue: "#1d3f9e" };
const FONTS = ["'Segoe Script', 'Brush Script MT', cursive", "'Lucida Handwriting', 'Apple Chancery', cursive", "italic 600 1em 'Times New Roman', serif"];
const font = (family: string, px: number) => (family.startsWith("italic") ? family.replace("1em", `${px}px`) : `${px}px ${family}`);

export function SignTool() {
  const t = useTranslations("pdf");
  const [file, setFile] = useState<File>();
  const [bytes, setBytes] = useState<Uint8Array>();
  const [signature, setSignature] = useState<NewMark>(null);
  const [marks, setMarks] = useState<EditorMark[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const { busy, run } = useRun();

  if (!file || !bytes)
    return (
      <FileDrop
        accept="application/pdf,.pdf"
        onFiles={([f]) =>
          run(async () => {
            setBytes(await readFile(f));
            setFile(f);
            setMarks([]);
          })
        }
      />
    );
  const current = marks.find((m) => m.id === selected);

  return (
    <div className="space-y-4">
      <PickedFile file={file} onClear={() => (setFile(undefined), setBytes(undefined))} />
      {signature?.kind === "image" ? (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border p-3 text-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={signature.url} alt={t("signature")} className="h-10 rounded border bg-white px-2" />
          <span className="text-muted-foreground">{t("sign.place")}</span>
          {current?.kind === "image" && (
            <label className="flex items-center gap-2">
              {t("sign.width")}
              <input
                type="range"
                min={8}
                max={60}
                value={Math.round(current.width * 100)}
                onChange={(e) => setMarks(marks.map((m) => (m.id === current.id ? { ...m, width: Number(e.target.value) / 100 } : m)))}
                className="accent-primary"
              />
            </label>
          )}
          <Button variant="outline" size="sm" className="ms-auto" onClick={() => setSignature(null)}>
            <PenLine className="size-4" />
            {t("sign.change")}
          </Button>
        </div>
      ) : (
        <SignaturePad onDone={setSignature} />
      )}
      <PageEditor bytes={bytes} marks={marks} onChange={setMarks} next={signature} selected={selected} onSelect={setSelected} />
      <Button disabled={!marks.length || busy} onClick={() => run(async () => download(await saveMarks(bytes, marks), renamed(file.name, "-signed")))}>
        <Save className="size-4" />
        {t("sign.save")}
      </Button>
    </div>
  );
}

/** Draw a signature with the mouse, a finger or a pen, or type it in a handwriting style. */
function SignaturePad({ onDone }: { onDone: (mark: NewMark) => void }) {
  const t = useTranslations("pdf");
  const [mode, setMode] = useState<"draw" | "type">("draw");
  const [ink, setInk] = useState<keyof typeof INKS>("blue");
  const [name, setName] = useState("");
  const [family, setFamily] = useState(FONTS[0]);
  const [drawn, setDrawn] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    // a sharp canvas on high-density screens
    const ratio = window.devicePixelRatio || 1;
    c.width = c.clientWidth * ratio;
    c.height = c.clientHeight * ratio;
    c.getContext("2d")!.scale(ratio, ratio);
  }, [mode]);

  const point = (e: PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const draw = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!last.current) return;
    const ctx = e.currentTarget.getContext("2d")!;
    const p = point(e);
    ctx.strokeStyle = INKS[ink];
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(last.current.x, last.current.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    last.current = p;
    setDrawn(true);
  };
  const clear = () => {
    const c = canvas.current!;
    c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
    setDrawn(false);
  };
  const done = async () => {
    const img = mode === "draw" ? await trimmedPng(canvas.current!) : await textPng(name.trim(), font(family, 64), INKS[ink]);
    if (!img) return;
    const url = URL.createObjectURL(new Blob([img.png.slice()], { type: "image/png" }));
    onDone({
      kind: "image",
      png: img.png,
      aspect: img.aspect,
      url,
      width: 0.25,
    });
  };

  return (
    <div className="space-y-3 rounded-lg border p-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-lg border p-1 text-sm">
          {(["draw", "type"] as const).map((m) => (
            <button key={m} type="button" onClick={() => setMode(m)} className={cn("rounded-md px-3 py-1", mode === m && "bg-primary text-primary-foreground")}>
              {t(`sign.${m}`)}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5 text-sm">
          {(Object.keys(INKS) as (keyof typeof INKS)[]).map((k) => (
            <button
              key={k}
              type="button"
              aria-label={t(`sign.${k}`)}
              aria-pressed={ink === k}
              onClick={() => setInk(k)}
              className={cn("size-6 rounded-full border-2", ink === k ? "border-primary" : "border-transparent")}
              style={{ background: INKS[k] }}
            />
          ))}
        </div>
      </div>
      {mode === "draw" ? (
        <div className="space-y-2">
          <canvas
            ref={canvas}
            aria-label={t("sign.pad")}
            className="h-40 w-full max-w-lg touch-none rounded-md border bg-white"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              last.current = point(e);
            }}
            onPointerMove={draw}
            onPointerUp={() => (last.current = null)}
          />
          <Button variant="ghost" size="sm" onClick={clear}>
            <Eraser className="size-4" />
            {t("sign.clear")}
          </Button>
        </div>
      ) : (
        <div className="grid max-w-lg gap-3">
          <div className="grid gap-1.5">
            <Label htmlFor="sig-name">{t("sign.name")}</Label>
            <Input id="sig-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="grid gap-2">
            {FONTS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFamily(f)}
                className={cn("rounded-md border bg-white px-3 py-2 text-start text-2xl text-black", family === f && "ring-2 ring-primary")}
                style={{ font: font(f, 26), color: INKS[ink] }}
              >
                {name || t("sign.name")}
              </button>
            ))}
          </div>
        </div>
      )}
      <Button disabled={mode === "draw" ? !drawn : !name.trim()} onClick={done}>
        <PenLine className="size-4" />
        {t("sign.use")}
      </Button>
    </div>
  );
}
