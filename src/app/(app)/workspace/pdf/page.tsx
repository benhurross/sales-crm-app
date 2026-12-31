"use client";

import { FileStack, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { TOOL_ICONS, TOOLS } from "./_components/tools";

/** The PDF tools. Every one runs in the browser: files are never uploaded, to us or anyone else. */
export default function PdfToolkitPage() {
  const t = useTranslations("pdf");
  return (
    <div className="rounded-xl border bg-card shadow-glass glass-sheen">
      <div className="flex items-center gap-4 border-b p-5">
        <div className="rounded-lg bg-primary/10 p-2.5 text-primary">
          <FileStack className="size-5" />
        </div>
        <div className="min-w-0">
          <h1 className="text-lg font-semibold">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">{t("description")}</p>
        </div>
      </div>
      <div className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3">
        {TOOLS.map((key) => {
          const Icon = TOOL_ICONS[key];
          return (
            <Link
              key={key}
              href={`/workspace/pdf/${key}`}
              className="group flex items-center gap-3 rounded-lg border p-3 transition-colors hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <div className="rounded-md bg-primary/10 p-2 text-primary">
                <Icon className="size-5" />
              </div>
              <div className="min-w-0">
                <div className="font-medium group-hover:text-primary">{t(`${key}.title`)}</div>
                <div className="text-xs text-muted-foreground">{t(`${key}.short`)}</div>
              </div>
            </Link>
          );
        })}
      </div>
      <p className="flex items-center gap-2 border-t px-5 py-3 text-xs text-muted-foreground">
        <ShieldCheck className="size-4 shrink-0 text-emerald-500" />
        {t("private")}
      </p>
    </div>
  );
}
