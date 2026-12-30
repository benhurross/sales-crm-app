import { describe, expect, it } from "vitest";
import {
  daysBetween,
  dueRenewals,
  monthNumber,
  nextYear,
  prospectDueDate,
  retentionRate,
  selectableYears,
  leadsYear,
} from "../src/lib/renewals";

describe("dates", () => {
  it("moves a policy date a year on, keeping 29 February valid", () => {
    expect(nextYear("2026-01-15")).toBe("2027-01-15");
    expect(nextYear("2028-02-29")).toBe("2029-02-28");
  });

  it("counts days between dates", () => {
    expect(daysBetween("2026-12-29", "2027-01-15")).toBe(17);
    expect(daysBetween("2027-01-15", "2026-12-29")).toBe(-17);
  });

  it("reads month names in short or long form", () => {
    expect(monthNumber("Apr")).toBe(4);
    expect(monthNumber("January")).toBe(1);
    expect(monthNumber("N/A")).toBeNull();
    expect(monthNumber(null)).toBeNull();
  });

  it("offers years from the first year of data to next year", () => {
    expect(selectableYears(new Date(2027, 5, 1))).toEqual([2026, 2027, 2028]);
  });

  it("opens the Leads page on next year from 1 November", () => {
    expect(leadsYear(new Date(2026, 9, 31))).toBe(2026);
    expect(leadsYear(new Date(2026, 10, 1))).toBe(2027);
    expect(leadsYear(new Date(2027, 0, 1))).toBe(2027);
  });
});

describe("prospectDueDate", () => {
  it("is the first of the renewal month, this year until the month ends, then next year", () => {
    expect(prospectDueDate("Jan", "2026-12-29")).toBe("2027-01-01");
    expect(prospectDueDate("Dec", "2026-12-29")).toBe("2026-12-01");
    expect(prospectDueDate("Feb", "2026-11-10")).toBe("2027-02-01");
    expect(prospectDueDate("N/A", "2026-11-10")).toBeNull();
  });
});

describe("dueRenewals", () => {
  const today = "2026-12-29";
  const lead = (id: number, status: "Secured" | "Pending" | "Lost", policyDate: string) => ({ id, producerId: 1, status, policyDate });

  it("lists secured deals to renew and lost deals to win back from 60 days before they are due", () => {
    const due = dueRenewals(
      [
        lead(1, "Secured", "2026-01-15"), // due 2027-01-15, 17 days away
        lead(2, "Lost", "2026-02-20"), // due 2027-02-20, 53 days away
        lead(3, "Secured", "2026-03-15"), // due 2027-03-15, 76 days away: not yet
        lead(4, "Pending", "2026-01-10"), // still open
        lead(5, "Secured", "2026-01-05"), // already renewed
        lead(6, "Secured", "2025-12-01"), // overdue since 2026-12-01
      ],
      new Set([5]),
      [],
      today,
    );
    expect(due.map((d) => [d.kind, d.source.id, d.dueDate, d.daysLeft])).toEqual([
      ["renewal", 6, "2026-12-01", -28],
      ["renewal", 1, "2027-01-15", 17],
      ["winBack", 2, "2027-02-20", 53],
    ]);
  });

  it("lists prospects 60 days before their renewal month", () => {
    const due = dueRenewals(
      [],
      new Set(),
      [
        { id: 1, producerId: 1, month: "Jan" },
        { id: 2, producerId: 1, month: "February" },
        { id: 3, producerId: 1, month: "Mar" }, // 2027-03-01 is 62 days away
        { id: 4, producerId: 1, month: null },
      ],
      today,
    );
    expect(due.map((d) => [d.kind, d.source.id, d.dueDate])).toEqual([
      ["prospect", 1, "2027-01-01"],
      ["prospect", 2, "2027-02-01"],
    ]);
  });
});

describe("retentionRate", () => {
  it("counts secured out of decided renewals", () => {
    expect(retentionRate([{ status: "Secured" }, { status: "Secured" }, { status: "Lost" }, { status: "Pending" }])).toBeCloseTo(2 / 3);
    expect(retentionRate([{ status: "Pending" }])).toBeNull();
  });
});
