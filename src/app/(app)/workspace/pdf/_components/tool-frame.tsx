"use client";

import { ArrowLeft, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { TOOL_ICONS, type ToolKey } from "./tools";

/** A tool's page: its name and purpose, the work area, and the reminder that files stay on this computer. */
export function ToolFrame({ tool, children }: { tool: ToolKey; children: ReactNode }) {
  const t = useTranslations("pdf");
  const Icon = TOOL_ICONS[tool];
  return (
    <div className="space-y-4">
      <Link href="/workspace/pdf" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4 rtl:rotate-180" />
        {t("title")}
      </Link>
      <div className="flex items-center gap-3">
        <div className="rounded-lg bg-primary/10 p-2.5 text-primary">
          <Icon className="size-5" />
        </div>
        <div>
          <h1 className="text-xl font-semibold">{t(`${tool}.title`)}</h1>
          <p className="text-sm text-muted-foreground">{t(`${tool}.description`)}</p>
        </div>
      </div>
      <div className="rounded-xl border bg-card p-5 shadow-glass">{children}</div>
      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <ShieldCheck className="size-4 shrink-0 text-emerald-500" />
        {t("private")}
      </p>
    </div>
  );
}
