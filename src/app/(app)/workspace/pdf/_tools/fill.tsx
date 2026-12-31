"use client";

import { Save } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { download, readFile, renamed } from "@/lib/pdf/browser";
import { fillForm, formFields, type FormField } from "@/lib/pdf/edit";
import { cn } from "@/lib/utils";
import { FileDrop } from "../_components/file-drop";
import { PageEditor, type EditorMark } from "../_components/page-editor";
import { saveMarks } from "../_components/save-marks";
import { useRun } from "../_components/use-run";
import { PickedFile } from "./picked-file";

const SIZES = [8, 10, 11, 12, 14, 16, 20, 24];

export function FillTool() {
  const t = useTranslations("pdf");
  const [file, setFile] = useState<File>();
  const [bytes, setBytes] = useState<Uint8Array>();
  const [fields, setFields] = useState<FormField[]>([]);
  const [values, setValues] = useState<Record<string, string | boolean>>({});
  const [flatten, setFlatten] = useState(false);
  const [mode, setMode] = useState<"form" | "write">("write");
  const [marks, setMarks] = useState<EditorMark[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [size, setSize] = useState(11);
  const { busy, run } = useRun();

  const pick = (f: File) =>
    run(async () => {
      const b = await readFile(f);
      const found = await formFields(b);
      setFields(found);
      setValues(Object.fromEntries(found.map((x) => [x.name, x.value])));
      setMode(found.length ? "form" : "write");
      setMarks([]);
      setFile(f);
      setBytes(b);
    });

  if (!file || !bytes) return <FileDrop accept="application/pdf,.pdf" onFiles={([f]) => pick(f)} />;
  const current = marks.find((m) => m.id === selected);
  const setFieldValue = (name: string, value: string | boolean) => setValues((v) => ({ ...v, [name]: value }));

  return (
    <div className="space-y-4">
      <PickedFile file={file} onClear={() => (setFile(undefined), setBytes(undefined))} />
      {fields.length > 0 && (
        <div className="inline-flex rounded-lg border p-1 text-sm">
          {(["form", "write"] as const).map((m) => (
            <button key={m} type="button" onClick={() => setMode(m)} className={cn("rounded-md px-3 py-1", mode === m && "bg-primary text-primary-foreground")}>
              {t(`fill.${m}`, { count: fields.length })}
            </button>
          ))}
        </div>
      )}

      {mode === "form" ? (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {fields.map((f) => (
              <div key={f.name} className="grid gap-1.5">
                {f.type === "checkbox" ? (
                  <label className="flex items-center gap-2 text-sm">
                    <Checkbox checked={values[f.name] === true} onCheckedChange={(v) => setFieldValue(f.name, v === true)} />
                    {f.name}
                  </label>
                ) : (
                  <>
                    <Label htmlFor={`f-${f.name}`}>{f.name}</Label>
                    {f.type === "choice" ? (
                      <Select value={String(values[f.name] ?? "")} onValueChange={(v) => setFieldValue(f.name, v)}>
                        <SelectTrigger id={`f-${f.name}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {f.options!.map((o) => (
                            <SelectItem key={o} value={o}>
                              {o}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Input id={`f-${f.name}`} value={String(values[f.name] ?? "")} onChange={(e) => setFieldValue(f.name, e.target.value)} />
                    )}
                  </>
                )}
              </div>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={flatten} onCheckedChange={(v) => setFlatten(v === true)} />
            {t("fill.flatten")}
          </label>
          <Button disabled={busy} onClick={() => run(async () => download(await fillForm(bytes, values, flatten), renamed(file.name, "-filled")))}>
            <Save className="size-4" />
            {t("fill.save")}
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="text-muted-foreground">{t("fill.hint")}</span>
            <Label htmlFor="size">{t("fill.size")}</Label>
            <Select
              value={String(current?.kind === "text" ? current.size : size)}
              onValueChange={(v) => {
                setSize(Number(v));
                if (current) setMarks(marks.map((m) => (m.id === current.id ? { ...m, size: Number(v) } : m)));
              }}
            >
              <SelectTrigger id="size" className="w-20">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SIZES.map((s) => (
                  <SelectItem key={s} value={String(s)}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <PageEditor bytes={bytes} marks={marks} onChange={setMarks} next={{ kind: "text", size }} selected={selected} onSelect={setSelected} />
          <Button
            disabled={!marks.some((m) => m.kind === "text" && m.text.trim()) || busy}
            onClick={() => run(async () => download(await saveMarks(bytes, marks), renamed(file.name, "-filled")))}
          >
            <Save className="size-4" />
            {t("fill.save")}
          </Button>
        </div>
      )}
    </div>
  );
}
