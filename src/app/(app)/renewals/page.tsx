"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { LegacyColumnDef } from "@tanstack/react-table/legacy";
import { Play } from "lucide-react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useMemo } from "react";
import { toast } from "sonner";
import { useCurrentUser } from "@/components/app-shell/current-user";
import { DataTable } from "@/components/data-table";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatAmount, formatCompact, formatDate, formatPercent } from "@/lib/format";
import { RENEWAL_WINDOW_DAYS, type RenewalKind } from "@/lib/renewals";

interface DueItem {
  kind: RenewalKind;
  id: number;
  client: string;
  cob: string | null;
  premium: number;
  producerName: string;
  insurerName: string | null;
  dueDate: string;
  daysLeft: number;
}

const KIND_STYLES: Record<RenewalKind, string> = {
  renewal: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/25",
  winBack: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/25",
  prospect: "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/25",
};

export default function RenewalsPage() {
  const user = useCurrentUser();
  const isSalesman = user.role === "salesman";
  const t = useTranslations("renewals");
  const tc = useTranslations("common");
  const tCob = useTranslations("cob");
  const locale = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery<{ items: DueItem[]; retention: number | null }>({
    queryKey: ["renewals"],
    queryFn: () => fetch("/api/renewals").then((r) => r.json()),
  });
  const items = useMemo(() => data?.items ?? [], [data]);

  const start = useMutation({
    mutationFn: async (item: DueItem) => {
      const res = await fetch("/api/renewals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: item.kind, id: item.id }),
      });
      if (!res.ok) throw new Error((await res.json()).error || tc("failed"));
      return item;
    },
    onSuccess: (item) => {
      for (const key of ["renewals", "leads", "prospects", "dashboard"]) queryClient.invalidateQueries({ queryKey: [key] });
      toast.success(t("started", { client: item.client }), { action: { label: t("openLeads"), onClick: () => router.push("/leads") } });
    },
    onError: (err: Error) => toast.error(err.message),
  });
  const { mutate: startItem, isPending: starting } = start;

  const summary = useMemo(() => {
    const overdue = items.filter((i) => i.daysLeft < 0);
    return { count: items.length, premium: items.reduce((s, i) => s + i.premium, 0), overdue: overdue.length };
  }, [items]);

  const columns = useMemo<LegacyColumnDef<DueItem, unknown>[]>(
    () => [
      {
        accessorKey: "dueDate",
        header: t("colDue"),
        size: 150,
        meta: { filter: "month" },
        cell: ({ row }) => {
          const { dueDate, daysLeft } = row.original;
          return (
            <div className="leading-tight">
              <div>{formatDate(dueDate, locale)}</div>
              <div className={`text-xs ${daysLeft < 0 ? "text-red-600 dark:text-red-400" : daysLeft <= 14 ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground"}`}>
                {daysLeft < 0 ? t("overdueBy", { days: -daysLeft }) : t("inDays", { days: daysLeft })}
              </div>
            </div>
          );
        },
      },
      { accessorKey: "client", header: t("colClient") },
      {
        accessorKey: "kind",
        header: t("colType"),
        size: 120,
        meta: { filterLabel: (v) => t(`kind.${v}`) },
        cell: ({ getValue }) => {
          const kind = getValue() as RenewalKind;
          return <Badge variant="outline" className={KIND_STYLES[kind]}>{t(`kind.${kind}`)}</Badge>;
        },
      },
      { accessorKey: "cob", header: t("colCob"), size: 100, meta: { filterLabel: (v) => tCob(v) }, cell: ({ getValue }) => (getValue() ? tCob(getValue() as string) : "--") },
      ...(isSalesman ? [] : [{ accessorKey: "producerName", header: t("colProducer"), size: 160 } satisfies LegacyColumnDef<DueItem, unknown>]),
      { accessorKey: "insurerName", header: t("colInsurer"), size: 160, cell: ({ getValue }) => (getValue() as string) || "--" },
      {
        accessorKey: "premium",
        header: t("colPremium"),
        size: 130,
        meta: { filter: "range" },
        cell: ({ getValue }) => formatAmount(getValue() as number),
      },
      {
        id: "actions",
        header: "",
        size: 90,
        enableSorting: false,
        cell: ({ row }) => (
          <Button size="sm" variant="outline" className="h-7" disabled={starting} onClick={() => startItem(row.original)}>
            <Play className="size-3.5" />
            {t("start")}
          </Button>
        ),
      },
    ],
    [t, tCob, locale, isSalesman, startItem, starting],
  );

  return (
    <div className="space-y-4">
      <PageHeader title={t("title")} description={t("description", { days: RENEWAL_WINDOW_DAYS })} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Summary label={t("due")} value={summary.count.toLocaleString()} sub={t("dueSub", { amount: formatCompact(summary.premium) })} />
        <Summary label={t("overdue")} value={summary.overdue.toLocaleString()} sub={t("overdueSub")} className={summary.overdue ? "text-red-600 dark:text-red-400" : undefined} />
        <Summary
          label={t("retention")}
          value={data?.retention == null ? "--" : formatPercent(data.retention)}
          sub={t("retentionSub", { year: new Date().getFullYear() })}
          className="text-emerald-600 dark:text-emerald-400"
        />
      </div>

      {isLoading ? (
        <div className="rounded-xl border bg-card p-8 text-center text-muted-foreground shadow-glass glass-sheen">{tc("loading")}</div>
      ) : (
        <DataTable columns={columns} data={items} />
      )}
    </div>
  );
}

function Summary({ label, value, sub, className }: { label: string; value: string; sub: string; className?: string }) {
  return (
    <div className="rounded-xl border bg-card p-4 shadow-glass glass-sheen">
      <div className="text-xs font-medium text-muted-foreground">{label}</div>
      <div className={`mt-1 text-2xl font-semibold tabular-nums ${className ?? ""}`}>{value}</div>
      <div className="mt-0.5 text-xs text-muted-foreground">{sub}</div>
    </div>
  );
}
