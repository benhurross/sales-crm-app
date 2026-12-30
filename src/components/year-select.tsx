"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { selectableYears } from "@/lib/renewals";

/** The calendar year a page shows: production and targets by policy year. */
export function useYear(initial = () => new Date().getFullYear()) {
  return useState(initial);
}

export function YearSelect({ value, onChange }: { value: number; onChange: (year: number) => void }) {
  const tc = useTranslations("common");
  const [years] = useState(() => selectableYears(new Date()));
  return (
    <select
      className="h-9 rounded-md border border-input bg-popover px-3 text-sm shadow-sm"
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      aria-label={tc("year")}
    >
      {years.map((y) => (
        <option key={y} value={y}>{y}</option>
      ))}
    </select>
  );
}
