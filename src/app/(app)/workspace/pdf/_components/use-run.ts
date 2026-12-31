"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";

/** Runs a tool's work, showing it is busy and turning a failure into a message. */
export function useRun() {
  const t = useTranslations("pdf");
  const [busy, setBusy] = useState(false);
  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    try {
      await work();
    } catch (err) {
      console.error(err);
      const message = err instanceof Error ? err.message : "";
      toast.error(message === "latin-only" || /WinAnsi/.test(message) ? t("latinOnly") : /encrypt|password/i.test(message) ? t("encrypted") : t("failed"));
    } finally {
      setBusy(false);
    }
  };
  return { busy, run };
}
