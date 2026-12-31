import { describe, expect, it } from "vitest";
import {
  computeKpis,
  monthlyVolume,
  monthOf,
  paceStatus,
  producerLeaderboard,
  producersInYear,
  teamTarget,
  yearTarget,
  yearElapsed,
  pipelineAging,
  statusBreakdown,
  type DashboardLead,
} from "../src/lib/dashboard";

const START = "2025-03-15";

function lead(overrides: Partial<DashboardLead> = {}): DashboardLead {
  return {
    id: 1,
    producerId: 1,
    prospectName: "Test Co",
    startWorkingDate: START,
    rfqType: "New",
    cob: "General",
    status: "Pending",
    estimatedPremium: "10000",
    city: "Jeddah",
    producerName: "Ali",
    producerCode: "J-1",
    ...overrides,
    // production counts by policy date, which defaults to the start date
    policyDate: overrides.policyDate ?? overrides.startWorkingDate ?? START,
  };
}

describe("computeKpis", () => {
  it("derives win rate, deal size, commission, quote and BOR rates", () => {
    const kpis = computeKpis([
      lead({ status: "Secured", estimatedPremium: "60000", commission: "6000", quoted: true, bor: true, startWorkingDate: "2025-03-01", quoteTimestamp: "2025-03-11" }),
      lead({ status: "Secured", estimatedPremium: "40000", commission: "4000", quoted: true, rfqType: "Renewal", startWorkingDate: "2025-03-01", quoteTimestamp: "2025-03-21" }),
      lead({ status: "Lost", estimatedPremium: "10000", commission: "999" }),
      lead({ status: "Pending" }),
    ]);
    expect(kpis.winRate).toBeCloseTo(2 / 3);
    expect(kpis.successRate).toBe(0.5);
    expect(kpis.avgDealSize).toBe(50000);
    expect(kpis.commissionEarned).toBe(10000);
    expect(kpis.quoted).toBe(2);
    expect(kpis.quoteRate).toBe(0.5);
    expect(kpis.borRate).toBe(0.25);
    expect(kpis.avgDaysToQuote).toBe(15);
    expect(kpis.newLeads).toBe(3);
    expect(kpis.renewalLeads).toBe(1);
  });

  it("has no average days to quote without quote dates", () => {
    expect(computeKpis([lead()]).avgDaysToQuote).toBeNull();
    expect(computeKpis([]).winRate).toBe(0);
  });

  it("returns zeros for empty array", () => {
    const kpis = computeKpis([]);
    expect(kpis.totalLeads).toBe(0);
    expect(kpis.secured).toBe(0);
    expect(kpis.pending).toBe(0);
    expect(kpis.lost).toBe(0);
    expect(kpis.securedPremium).toBe(0);
    expect(kpis.pendingPremium).toBe(0);
    expect(kpis.lostPremium).toBe(0);
    expect(kpis.totalPremium).toBe(0);
    expect(kpis.successRate).toBe(0);
  });

  it("counts statuses correctly", () => {
    const leads = [
      lead({ status: "Secured", estimatedPremium: "50000" }),
      lead({ status: "Secured", estimatedPremium: "30000" }),
      lead({ status: "Pending", estimatedPremium: "20000" }),
      lead({ status: "Lost", estimatedPremium: "10000" }),
    ];
    const kpis = computeKpis(leads);
    expect(kpis.totalLeads).toBe(4);
    expect(kpis.secured).toBe(2);
    expect(kpis.pending).toBe(1);
    expect(kpis.lost).toBe(1);
  });

  it("sums premiums by status", () => {
    const leads = [
      lead({ status: "Secured", estimatedPremium: "50000" }),
      lead({ status: "Secured", estimatedPremium: "30000" }),
      lead({ status: "Pending", estimatedPremium: "20000" }),
      lead({ status: "Lost", estimatedPremium: "10000" }),
    ];
    const kpis = computeKpis(leads);
    expect(kpis.securedPremium).toBe(80000);
    expect(kpis.pendingPremium).toBe(20000);
    expect(kpis.lostPremium).toBe(10000);
    expect(kpis.totalPremium).toBe(110000);
  });

  it("calculates success rate", () => {
    const leads = [
      lead({ status: "Secured" }),
      lead({ status: "Pending" }),
      lead({ status: "Lost" }),
      lead({ status: "Secured" }),
    ];
    const kpis = computeKpis(leads);
    expect(kpis.successRate).toBe(0.5);
  });
});

describe("statusBreakdown", () => {
  it("splits premium by status per group, sorted", () => {
    const rows = statusBreakdown(
      [
        lead({ cob: "Motor", status: "Secured", estimatedPremium: "100" }),
        lead({ cob: "Medical", status: "Lost", estimatedPremium: "50" }),
        lead({ cob: "Motor", status: "Pending", estimatedPremium: "30" }),
      ],
      (l) => l.cob,
    );
    expect(rows).toEqual([
      { name: "Medical", secured: 0, pending: 0, lost: 50 },
      { name: "Motor", secured: 100, pending: 30, lost: 0 },
    ]);
  });

  it("groups by month with monthOf", () => {
    const rows = statusBreakdown([lead({ startWorkingDate: "2025-03-15" }), lead({ startWorkingDate: "2025-01-02" })], monthOf);
    expect(rows.map((r) => r.name)).toEqual(["2025-01", "2025-03"]);
  });

  it("puts production in the policy month, not the month work started", () => {
    const renewal = lead({ startWorkingDate: "2026-11-05", policyDate: "2027-01-15" });
    expect(monthOf(renewal)).toBe("2027-01");
  });
});

describe("pipelineAging", () => {
  it("buckets pending leads by days since start", () => {
    const today = new Date("2025-06-30");
    const rows = pipelineAging(
      [
        lead({ startWorkingDate: "2025-06-20", estimatedPremium: "10" }),
        lead({ startWorkingDate: "2025-05-15", estimatedPremium: "20" }),
        lead({ startWorkingDate: "2025-04-15", estimatedPremium: "30" }),
        lead({ startWorkingDate: "2025-01-01", estimatedPremium: "40" }),
        lead({ startWorkingDate: "2025-01-01", status: "Secured" }),
      ],
      today,
    );
    expect(rows.map((r) => r.count)).toEqual([1, 1, 1, 1]);
    expect(rows.map((r) => r.value)).toEqual([10, 20, 30, 40]);
  });
});

describe("monthlyVolume", () => {
  it("counts new and renewal leads per month", () => {
    expect(
      monthlyVolume([
        lead({ startWorkingDate: "2025-02-01", rfqType: "Renewal" }),
        lead({ startWorkingDate: "2025-01-05" }),
        lead({ startWorkingDate: "2025-02-09" }),
      ]),
    ).toEqual([
      { name: "2025-01", New: 1, Renewal: 0 },
      { name: "2025-02", New: 1, Renewal: 1 },
    ]);
  });
});

describe("producerLeaderboard", () => {
  it("ranks by secured premium and drops producers with no leads and no target", () => {
    const rows = producerLeaderboard(
      [
        lead({ producerId: 1, status: "Secured", estimatedPremium: "100" }),
        lead({ producerId: 1, status: "Lost" }),
        lead({ producerId: 2, status: "Secured", estimatedPremium: "500" }),
        lead({ producerId: 2, status: "Pending", estimatedPremium: "70" }),
      ],
      [
        { id: 1, name: "A", annualTarget: "1000" },
        { id: 2, name: "B", annualTarget: "0" },
        { id: 3, name: "C", annualTarget: "0" },
        { id: 4, name: "D", annualTarget: "50" },
      ],
      2026,
    );
    expect(rows.map((r) => r.name)).toEqual(["B", "A", "D"]);
    expect(rows[0]).toMatchObject({ leads: 2, closed: 1, winRate: 1, pipeline: 70, achievement: 0 });
    expect(rows[1]).toMatchObject({ winRate: 0.5, achievement: 0.1 });
  });
});

describe("paceStatus and yearElapsed", () => {
  it("compares achievement with the share of the year gone", () => {
    expect(yearElapsed(new Date(2026, 0, 1))).toBe(0);
    expect(yearElapsed(new Date(2026, 6, 2, 12))).toBeCloseTo(0.5, 2);
    expect(yearElapsed(new Date(2026, 6, 2, 12), 2025)).toBe(1);
    expect(yearElapsed(new Date(2026, 6, 2, 12), 2027)).toBe(0);
    expect(paceStatus(0.6, 0.5)).toEqual({ label: "On pace", tone: "good" });
    expect(paceStatus(0.3, 0.5).tone).toBe("warning");
    expect(paceStatus(0.1, 0.5).tone).toBe("critical");
  });
});

describe("yearTarget and teamTarget", () => {
  it("counts active salesmen in full and former salesmen up to their leaving date", () => {
    expect(
      teamTarget(
        [
          { annualTarget: "10000000", employmentStatus: "Active" },
          { annualTarget: "5000000", employmentStatus: "Resigned" },
          { annualTarget: "9000000", employmentStatus: "Transferred" },
          { annualTarget: "2000000" },
        ],
        2026,
      ),
    ).toBe(12_000_000);
  });

  it("prorates a former salesman's target by the share of the year worked", () => {
    const left = (leavingDate: string) => ({ annualTarget: "3650000", employmentStatus: "Resigned", leavingDate });
    // 2026 has 365 days: the leaving day counts as worked
    expect(yearTarget(left("2026-01-01"), 2026)).toBeCloseTo(10_000);
    expect(yearTarget(left("2026-06-30"), 2026)).toBeCloseTo(1_810_000);
    expect(yearTarget(left("2026-12-31"), 2026)).toBeCloseTo(3_650_000);
    expect(yearTarget(left("2025-11-30"), 2026)).toBe(0);
    expect(yearTarget(left("2027-03-01"), 2026)).toBe(3_650_000);
    expect(yearTarget({ ...left("2026-06-30"), employmentStatus: "Active" }, 2026)).toBe(3_650_000);
  });

  it("leaves former salesmen with no leads out of the leaderboard", () => {
    const rows = producerLeaderboard(
      [lead({ producerId: 2, status: "Secured", estimatedPremium: "100" })],
      [
        { id: 1, name: "Active", annualTarget: "1000", employmentStatus: "Active" },
        { id: 2, name: "Gone with leads", annualTarget: "1000", employmentStatus: "Resigned" },
        { id: 3, name: "Gone", annualTarget: "1000", employmentStatus: "Resigned" },
        { id: 4, name: "Left in June", annualTarget: "1000", employmentStatus: "Resigned", leavingDate: "2026-06-30" },
      ],
      2026,
    );
    expect(rows.map((r) => r.name)).toEqual(["Gone with leads", "Active", "Left in June"]);
    expect(rows[2].target).toBeCloseTo(495.89, 2);
  });
});

describe("producersInYear", () => {
  const p = (id: number, employmentStatus: string, leavingDate: string | null) => ({ id, annualTarget: "1", employmentStatus, leavingDate });
  const all = [p(1, "Active", null), p(2, "Resigned", "2026-06-30"), p(3, "Resigned", "2025-12-31"), p(4, "Resigned", null), p(5, "Transferred", null)];

  it("keeps active salesmen and those who left during or after the year", () => {
    expect(producersInYear(all, 2026, new Set()).map((x) => x.id)).toEqual([1, 2]);
    expect(producersInYear(all, 2025, new Set()).map((x) => x.id)).toEqual([1, 2, 3]);
    expect(producersInYear(all, 2027, new Set()).map((x) => x.id)).toEqual([1]);
  });

  it("keeps a former salesman who has leads in the year", () => {
    expect(producersInYear(all, 2026, new Set([4])).map((x) => x.id)).toEqual([1, 2, 4]);
  });
});
