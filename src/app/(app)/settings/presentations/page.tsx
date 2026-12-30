"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RIYAL } from "@/lib/format";
import type { PresentationThresholds } from "@/lib/presentations";

/** The deal size a lead needs before a salesman can generate a tailored presentation for it. */
export default function PresentationSettingsPage() {
  const t = useTranslations("presentationSettings");
  const { data } = useQuery<PresentationThresholds>({
    queryKey: ["settings-presentations"],
    queryFn: () => fetch("/api/settings/presentations").then((r) => r.json()),
  });

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} description={t("description")} />
      {data && <ThresholdsForm key={`${data.premium}-${data.commission}`} initial={data} />}
    </div>
  );
}

function ThresholdsForm({ initial }: { initial: PresentationThresholds }) {
  const t = useTranslations("presentationSettings");
  const tc = useTranslations("common");
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ premium: String(initial.premium), commission: String(initial.commission) });
  const valid = [form.premium, form.commission].every((v) => v.trim() !== "" && Number(v) >= 0);

  const save = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/settings/presentations", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ premium: Number(form.premium), commission: Number(form.commission) }),
      });
      if (!res.ok) throw new Error((await res.json()).error || tc("failed"));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["settings-presentations"] });
      queryClient.invalidateQueries({ queryKey: ["presentations"] });
      toast.success(t("saved"));
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return (
    <form
      className="grid max-w-md gap-4 rounded-xl border bg-card p-6 shadow-glass"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <p className="text-sm text-muted-foreground">{t("rule")}</p>
      {(["premium", "commission"] as const).map((key) => (
        <div key={key} className="grid gap-1.5">
          <Label htmlFor={key}>
            {t(key)} ({RIYAL})
          </Label>
          <Input id={key} type="number" min={0} step={1000} value={form[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} />
        </div>
      ))}
      <p className="text-xs text-muted-foreground">{t("exception")}</p>
      <div>
        <Button type="submit" disabled={!valid || save.isPending}>
          {tc("save")}
        </Button>
      </div>
    </form>
  );
}
