"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { PresentationList } from "./types";

export interface PresentationLead {
  id: number;
  prospectName: string;
  city: string;
}

const LANGUAGES = ["en", "ar"] as const;
type Language = (typeof LANGUAGES)[number];

export const profileUrl = (language: Language, city?: string) =>
  `/api/presentations/profile?language=${language}${city ? `&city=${encodeURIComponent(city)}` : ""}`;

/**
 * Asks about the client before Claude builds its deck. Without a website there is nothing to research,
 * so the salesman downloads the ready-made Company Profile instead.
 */
export function PresentationDialog({ lead, onClose }: { lead: PresentationLead | null; onClose: () => void }) {
  return (
    <Dialog open={lead !== null} onOpenChange={(open) => !open && onClose()}>
      {lead && <DialogBody key={lead.id} lead={lead} onClose={onClose} />}
    </Dialog>
  );
}

function DialogBody({ lead, onClose }: { lead: PresentationLead; onClose: () => void }) {
  const t = useTranslations("presentations");
  const tc = useTranslations("common");
  const router = useRouter();
  const queryClient = useQueryClient();
  const [languages, setLanguages] = useState<Language[]>(["en"]);
  const [form, setForm] = useState({ website: "", industry: "", locations: "", currentCover: "", needs: "", notes: "" });
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const { data } = useQuery<PresentationList>({
    queryKey: ["presentations", { leadId: lead.id }],
    queryFn: () => fetch(`/api/presentations?leadId=${lead.id}`).then((r) => r.json()),
  });
  // a language that already has a deck cannot be generated again, unless it failed
  const taken = new Set((data?.items ?? []).filter((p) => p.status !== "failed").map((p) => p.language));
  const chosen = languages.filter((l) => !taken.has(l));
  const website = form.website.trim();
  const validWebsite = /^https?:\/\/\S+\.\S+/.test(website);

  const generate = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/presentations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadId: lead.id, languages: chosen, ...form, website }),
      });
      if (!res.ok) throw new Error((await res.json()).error || tc("failed"));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["presentations"] });
      toast.success(t("generating", { client: lead.prospectName }), { action: { label: t("open"), onClick: () => router.push("/presentations") } });
      onClose();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const toggle = (l: Language, on: boolean) => setLanguages((ls) => (on ? [...ls, l] : ls.filter((x) => x !== l)));

  return (
    <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{t("createTitle")}</DialogTitle>
        <DialogDescription>{t("createDescription", { client: lead.prospectName })}</DialogDescription>
      </DialogHeader>

      <div className="grid gap-4">
        <div className="grid gap-2">
          <Label>{t("languages")}</Label>
          <div className="flex gap-5">
            {LANGUAGES.map((l) => (
              <label key={l} className="flex items-center gap-2 text-sm">
                <Checkbox checked={languages.includes(l) && !taken.has(l)} disabled={taken.has(l)} onCheckedChange={(v) => toggle(l, v === true)} />
                {t(`language.${l}`)}
                {taken.has(l) && <span className="text-xs text-muted-foreground">{t("alreadyCreated")}</span>}
              </label>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">{t("oneEach")}</p>
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor="website">{t("website")}</Label>
          <Input id="website" type="url" placeholder="https://" value={form.website} onChange={set("website")} />
          {!website && <p className="text-xs text-muted-foreground">{t("noWebsite")}</p>}
          {website && !validWebsite && <p className="text-xs text-destructive">{t("invalidWebsite")}</p>}
        </div>

        {validWebsite && (
          <>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-1.5">
                <Label htmlFor="industry">{t("industry")}</Label>
                <Input id="industry" value={form.industry} onChange={set("industry")} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="locations">{t("locations")}</Label>
                <Input id="locations" value={form.locations} onChange={set("locations")} />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="currentCover">{t("currentCover")}</Label>
              <Input id="currentCover" value={form.currentCover} onChange={set("currentCover")} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="needs">{t("needs")}</Label>
              <Textarea id="needs" rows={2} value={form.needs} onChange={set("needs")} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="notes">{t("notes")}</Label>
              <Textarea id="notes" rows={2} value={form.notes} onChange={set("notes")} />
            </div>
            {data && !data.enabled && <p className="text-sm text-destructive">{t("disabled")}</p>}
          </>
        )}
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          {tc("cancel")}
        </Button>
        {validWebsite ? (
          <Button disabled={!chosen.length || !data?.enabled || generate.isPending} onClick={() => generate.mutate()}>
            <Sparkles className="size-4" />
            {t("generate")}
          </Button>
        ) : (
          languages.map((l) => (
            <Button key={l} asChild>
              <a href={profileUrl(l, lead.city)} download>
                <Download className="size-4" />
                {t("downloadProfile", { language: t(`language.${l}`) })}
              </a>
            </Button>
          ))
        )}
      </DialogFooter>
    </DialogContent>
  );
}
