/**
 * The renewal cycle: production counts in the month a policy starts or renews, but salesmen
 * start working on a renewal, a win-back or a prospect 60 days before that date.
 */

export const RENEWAL_WINDOW_DAYS = 60;

/** The first year with data in the CRM. */
export const FIRST_YEAR = 2026;

const DAY_MS = 86_400_000;

/** Years a user can pick: from the first year with data to next year, for planning targets. */
/** The year the Leads page opens on: next year once its renewal window opens on 1 November. */
export function leadsYear(today: Date): number {
  return today.getMonth() >= 10 ? today.getFullYear() + 1 : today.getFullYear();
}

export function selectableYears(today: Date): number[] {
  const years: number[] = [];
  for (let y = FIRST_YEAR; y <= today.getFullYear() + 1; y++) years.push(y);
  return years;
}

/** A local date as YYYY-MM-DD. */
export const isoDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Whole days from `from` to `to` (YYYY-MM-DD), negative when `to` is earlier. */
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);

/** The same date a year later; 29 February becomes 28 February. */
export function nextYear(date: string): string {
  const [y, m, d] = date.split("-");
  return `${Number(y) + 1}-${m}-${m === "02" && d === "29" ? "28" : d}`;
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** 1 to 12 for a month name such as "Apr" or "April"; null for anything else. */
export function monthNumber(name: string | null): number | null {
  const i = MONTHS.indexOf((name ?? "").trim().slice(0, 3).toLowerCase());
  return i < 0 ? null : i + 1;
}

/**
 * When a prospect's policy next renews: the first of their renewal month, this year while
 * that month has not ended, otherwise next year. null when the month is unknown.
 */
export function prospectDueDate(month: string | null, today: string): string | null {
  const m = monthNumber(month);
  if (!m) return null;
  const [year, thisMonth] = today.split("-").map(Number);
  return `${m >= thisMonth ? year : year + 1}-${String(m).padStart(2, "0")}-01`;
}

export type RenewalKind = "renewal" | "winBack" | "prospect";

export interface RenewalSourceLead {
  id: number;
  producerId: number;
  status: "Secured" | "Pending" | "Lost";
  policyDate: string;
}

export interface RenewalSourceProspect {
  id: number;
  producerId: number;
  month: string | null;
}

export interface DueRenewal<L, P> {
  kind: RenewalKind;
  source: L | P;
  dueDate: string;
  /** Days until the due date; negative once it has passed. */
  daysLeft: number;
}

/**
 * What salesmen should be working on today: secured deals to renew and lost deals to win back
 * a year after their policy date, and prospects before their renewal month, each from
 * `window` days before it is due. A deal drops off once a lead renewing it exists.
 */
export function dueRenewals<L extends RenewalSourceLead, P extends RenewalSourceProspect>(
  leads: L[],
  renewed: Set<number>,
  prospects: P[],
  today: string,
  window = RENEWAL_WINDOW_DAYS,
): DueRenewal<L, P>[] {
  const due: DueRenewal<L, P>[] = [];
  for (const l of leads) {
    if (l.status === "Pending" || renewed.has(l.id)) continue;
    const dueDate = nextYear(l.policyDate);
    const daysLeft = daysBetween(today, dueDate);
    if (daysLeft <= window) due.push({ kind: l.status === "Secured" ? "renewal" : "winBack", source: l, dueDate, daysLeft });
  }
  for (const p of prospects) {
    const dueDate = prospectDueDate(p.month, today);
    if (!dueDate) continue;
    const daysLeft = daysBetween(today, dueDate);
    if (daysLeft <= window) due.push({ kind: "prospect", source: p, dueDate, daysLeft });
  }
  return due.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

/** Share of decided renewals (secured or lost) that were secured; null when none is decided yet. */
export function retentionRate(renewals: { status: "Secured" | "Pending" | "Lost" }[]): number | null {
  const decided = renewals.filter((r) => r.status !== "Pending");
  return decided.length ? decided.filter((r) => r.status === "Secured").length / decided.length : null;
}
