"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { LegacyColumnDef } from "@tanstack/react-table/legacy";
import { Check, Download, Loader2, RotateCcw, Upload } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useCurrentUser } from "@/components/app-shell/current-user";
import { DataTable } from "@/components/data-table";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { PresentationDialog, profileUrl, type PresentationLead } from "./presentation-dialog";
import type { PresentationItem, PresentationList, PresentationStatus } from "./types";

const STATUS_STYLES: Record<PresentationStatus, string> = {
  generating: "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/25",
  failed: "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/25",
  review: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/25",
  approved: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/25",
};

export default function PresentationsPage() {
  const user = useCurrentUser();
  const isSalesman = user.role === "salesman";
  const t = useTranslations("presentations");
  const tc = useTranslations("common");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [retryLead, setRetryLead] = useState<PresentationLead | null>(null);
  const uploadFor = useRef<number | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const { data, isLoading } = useQuery<PresentationList>({
    queryKey: ["presentations"],
    queryFn: () => fetch("/api/presentations").then((r) => r.json()),
    // decks take a few minutes to build
    refetchInterval: (q) => (q.state.data?.items.some((i) => i.status === "generating") ? 10_000 : false),
  });
  const items = useMemo(() => data?.items ?? [], [data]);
  const approver = data?.approver ?? false;

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["presentations"] });
  const call = async (url: string, init: RequestInit) => {
    const res = await fetch(url, init);
    if (!res.ok) throw new Error((await res.json()).error || tc("failed"));
  };
  const approve = useMutation({
    mutationFn: (id: number) => call(`/api/presentations/${id}/approve`, { method: "POST" }),
    onSuccess: () => {
      refresh();
      toast.success(t("approved"));
    },
    onError: (err: Error) => toast.error(err.message),
  });
  const upload = useMutation({
    mutationFn: ({ id, file }: { id: number; file: File }) => {
      const body = new FormData();
      body.set("file", file);
      return call(`/api/presentations/${id}/file`, { method: "PUT", body });
    },
    onSuccess: () => {
      refresh();
      toast.success(t("uploaded"));
    },
    onError: (err: Error) => toast.error(err.message),
  });
  const { mutate: approveDeck } = approve;

  const columns = useMemo<LegacyColumnDef<PresentationItem, unknown>[]>(
    () => [
      { accessorKey: "createdAt", header: t("colRequested"), size: 130, meta: { filter: "month" }, cell: ({ getValue }) => formatDate(getValue() as string, locale) },
      { accessorKey: "client", header: t("colClient") },
      ...(isSalesman ? [] : [{ accessorKey: "producerName", header: t("colProducer"), size: 160 } satisfies LegacyColumnDef<PresentationItem, unknown>]),
      { accessorKey: "language", header: t("colLanguage"), size: 110, meta: { filterLabel: (v) => t(`language.${v}`) }, cell: ({ getValue }) => t(`language.${getValue() as string}`) },
      {
        accessorKey: "status",
        header: t("colStatus"),
        size: 170,
        meta: { filterLabel: (v) => t(`status.${v}`) },
        cell: ({ row }) => {
          const { status, error, improved } = row.original;
          return (
            <div className="flex items-center gap-1.5" title={error ?? undefined}>
              <Badge variant="outline" className={STATUS_STYLES[status]}>
                {status === "generating" && <Loader2 className="size-3 animate-spin" />}
                {t(`status.${status}`)}
              </Badge>
              {improved && <span className="text-xs text-muted-foreground">{t("improved")}</span>}
            </div>
          );
        },
      },
      { accessorKey: "reviewedBy", header: t("colReviewedBy"), size: 150, cell: ({ getValue }) => (getValue() as string) || "--" },
      ...(approver
        ? [
            {
              id: "tokens",
              header: t("colTokens"),
              size: 120,
              enableColumnFilter: false,
              accessorFn: (r: PresentationItem) => (r.inputTokens ?? 0) + (r.outputTokens ?? 0),
              cell: ({ getValue }: { getValue: () => unknown }) => ((getValue() as number) ? (getValue() as number).toLocaleString() : "--"),
            } satisfies LegacyColumnDef<PresentationItem, unknown>,
          ]
        : []),
      {
        id: "actions",
        header: "",
        size: 230,
        enableSorting: false,
        cell: ({ row }) => {
          const p = row.original;
          const canDownload = p.status === "approved" || (approver && p.status === "review");
          return (
            <div className="flex gap-1">
              {canDownload && (
                <Button size="sm" variant="outline" className="h-7" asChild>
                  <a href={`/api/presentations/${p.id}/file`} download>
                    <Download className="size-3.5" />
                    {t("download")}
                  </a>
                </Button>
              )}
              {approver && p.status === "review" && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7"
                    title={t("uploadHint")}
                    onClick={() => {
                      uploadFor.current = p.id;
                      fileInput.current?.click();
                    }}
                  >
                    <Upload className="size-3.5" />
                    {t("upload")}
                  </Button>
                  <Button size="sm" className="h-7" onClick={() => approveDeck(p.id)}>
                    <Check className="size-3.5" />
                    {t("approve")}
                  </Button>
                </>
              )}
              {p.status === "review" && !approver && <span className="text-xs text-muted-foreground">{t("awaitingApproval")}</span>}
              {p.status === "failed" && (
                <Button size="sm" variant="outline" className="h-7" onClick={() => setRetryLead({ id: p.leadId, prospectName: p.client, city: p.city })}>
                  <RotateCcw className="size-3.5" />
                  {t("retry")}
                </Button>
              )}
            </div>
          );
        },
      },
    ],
    [t, locale, isSalesman, approver, approveDeck],
  );

  return (
    <div className="space-y-4">
      <PageHeader title={t("title")} description={t(approver ? "descriptionApprover" : "description")}>
        {(["en", "ar"] as const).map((l) => (
          <Button key={l} variant="outline" asChild>
            <a href={profileUrl(l)} download>
              <Download className="size-4" />
              {t("downloadProfile", { language: t(`language.${l}`) })}
            </a>
          </Button>
        ))}
      </PageHeader>

      {isLoading ? (
        <div className="rounded-xl border bg-card p-8 text-center text-muted-foreground shadow-glass glass-sheen">{tc("loading")}</div>
      ) : (
        <DataTable columns={columns} data={items} />
      )}

      <input
        ref={fileInput}
        type="file"
        accept=".pptx"
        className="hidden"
        aria-label={t("upload")}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file && uploadFor.current) upload.mutate({ id: uploadFor.current, file });
          e.target.value = "";
        }}
      />
      <PresentationDialog lead={retryLead} onClose={() => setRetryLead(null)} />
    </div>
  );
}
