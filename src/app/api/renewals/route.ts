import { and, eq, isNotNull, ne } from "drizzle-orm";
import { dueRenewals, isoDay, nextYear, prospectDueDate, retentionRate } from "@/lib/renewals";
import { apiError } from "@/server/api-error";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";
import { getSession } from "@/server/session";
import { leadInYear } from "@/server/years";

/** The signed-in salesman's producer id; undefined for managers, who see everyone; null for a salesman without one. */
async function ownProducer(user: { id: string; role?: string | null }): Promise<number | null | undefined> {
  if (user.role !== "salesman") return undefined;
  const [p] = await db.select({ id: schema.producer.id }).from(schema.producer).where(eq(schema.producer.userId, user.id)).limit(1);
  return p?.id ?? null;
}

const decidedLeads = () =>
  db
    .select({
      id: schema.lead.id,
      producerId: schema.lead.producerId,
      client: schema.lead.prospectName,
      cob: schema.lead.cob,
      status: schema.lead.status,
      premium: schema.lead.estimatedPremium,
      policyDate: schema.lead.policyDate,
      producerName: schema.producer.name,
      insurerName: schema.insuranceCompany.name,
    })
    .from(schema.lead)
    .innerJoin(schema.producer, eq(schema.lead.producerId, schema.producer.id))
    .leftJoin(schema.insuranceCompany, eq(schema.lead.currentInsurerId, schema.insuranceCompany.id));

const openProspects = () =>
  db
    .select({
      id: schema.prospectClient.id,
      producerId: schema.prospectClient.producerId,
      client: schema.prospectClient.clientName,
      cob: schema.prospectClient.lob,
      month: schema.prospectClient.month,
      premium: schema.prospectClient.premiums,
      producerName: schema.producer.name,
      insurerName: schema.insuranceCompany.name,
    })
    .from(schema.prospectClient)
    .innerJoin(schema.producer, eq(schema.prospectClient.producerId, schema.producer.id))
    .leftJoin(schema.insuranceCompany, eq(schema.prospectClient.currentInsurerId, schema.insuranceCompany.id));

/** Renewals, win-backs and prospects due within the renewal window, and this year's renewal retention. */
export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) return apiError(request, "unauthorized", 401);
  const producerId = await ownProducer(session.user);
  if (producerId === null) return Response.json({ items: [], retention: null });

  const mine = <T extends { producerId: number }>(rows: T[]) => (producerId ? rows.filter((r) => r.producerId === producerId) : rows);
  const [leads, renewedRows, prospects, renewals] = await Promise.all([
    decidedLeads().where(ne(schema.lead.status, "Pending")),
    db.selectDistinct({ id: schema.lead.renewalOfId }).from(schema.lead).where(isNotNull(schema.lead.renewalOfId)),
    openProspects().where(eq(schema.prospectClient.status, "prospect")),
    db
      .select({ producerId: schema.lead.producerId, status: schema.lead.status })
      .from(schema.lead)
      .where(and(isNotNull(schema.lead.renewalOfId), eq(schema.lead.rfqType, "Renewal"), leadInYear(new Date().getFullYear()))),
  ]);

  const renewed = new Set(renewedRows.map((r) => r.id!));
  const items = dueRenewals(mine(leads), renewed, mine(prospects), isoDay(new Date())).map(({ kind, source, dueDate, daysLeft }) => ({
    kind,
    id: source.id,
    client: source.client,
    cob: source.cob,
    premium: Number(source.premium ?? 0),
    producerName: source.producerName,
    insurerName: source.insurerName,
    dueDate,
    daysLeft,
  }));
  return Response.json({ items, retention: retentionRate(mine(renewals)) });
}

/**
 * Starts work on a due item: a Pending lead for the client, with the due date as its policy date.
 * Body: { kind: "renewal" | "winBack" | "prospect", id }, the id of the earlier lead or of the prospect.
 */
export async function POST(request: Request) {
  const session = await getSession(request);
  if (!session) return apiError(request, "unauthorized", 401);
  const producerId = await ownProducer(session.user);
  const { kind, id } = (await request.json()) as { kind: string; id: number };
  const today = isoDay(new Date());

  if (kind === "prospect") {
    const [p] = await db.select().from(schema.prospectClient).where(eq(schema.prospectClient.id, id));
    if (!p || p.status !== "prospect") return apiError(request, "notFound", 404);
    if (producerId !== undefined && p.producerId !== producerId) return apiError(request, "forbidden", 403);
    const [producer] = await db.select({ region: schema.producer.region }).from(schema.producer).where(eq(schema.producer.id, p.producerId));
    const [row] = await db
      .insert(schema.lead)
      .values({
        producerId: p.producerId,
        prospectName: p.clientName,
        startWorkingDate: today,
        policyDate: prospectDueDate(p.month, today) ?? today,
        rfqType: "New",
        cob: p.lob ?? "General",
        estimatedPremium: p.premiums ?? "0",
        currentInsurerId: p.currentInsurerId,
        city: producer.region,
        prospectClientId: p.id,
      })
      .returning();
    await db.update(schema.prospectClient).set({ status: "converted", updatedAt: new Date() }).where(eq(schema.prospectClient.id, p.id));
    return Response.json(row, { status: 201 });
  }

  const [l] = await db.select().from(schema.lead).where(eq(schema.lead.id, id));
  if (!l || l.status === "Pending") return apiError(request, "notFound", 404);
  if (producerId !== undefined && l.producerId !== producerId) return apiError(request, "forbidden", 403);
  const [existing] = await db.select({ id: schema.lead.id }).from(schema.lead).where(eq(schema.lead.renewalOfId, l.id)).limit(1);
  if (existing) return apiError(request, "alreadyStarted", 409);

  const [row] = await db
    .insert(schema.lead)
    .values({
      producerId: l.producerId,
      prospectName: l.prospectName,
      startWorkingDate: today,
      policyDate: nextYear(l.policyDate),
      // a secured client renews with us; a lost one is new business when won back
      rfqType: l.status === "Secured" ? "Renewal" : "New",
      cob: l.cob,
      estimatedPremium: l.estimatedPremium,
      currentInsurerId: l.currentInsurerId,
      city: l.city,
      prospectClientId: l.prospectClientId,
      renewalOfId: l.id,
    })
    .returning();
  return Response.json(row, { status: 201 });
}
