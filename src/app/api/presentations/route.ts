import { and, desc, eq, inArray } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { after } from "next/server";
import { apiError } from "@/server/api-error";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";
import type { Brief } from "@/server/presentations/generate";
import { failStaleGenerations, generationEnabled, isApprover, runGeneration } from "@/server/presentations/store";
import { getSession } from "@/server/session";

/** The signed-in salesman's producer id; undefined for everyone else, who see every deck. */
async function ownProducer(user: { id: string; role?: string | null }): Promise<number | null | undefined> {
  if (user.role !== "salesman") return undefined;
  const [p] = await db.select({ id: schema.producer.id }).from(schema.producer).where(eq(schema.producer.userId, user.id)).limit(1);
  return p?.id ?? null;
}

const requester = alias(schema.user, "requester");
const reviewer = alias(schema.user, "reviewer");

export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) return apiError(request, "unauthorized", 401);
  await failStaleGenerations();

  const approver = isApprover(session.user.email);
  const producerId = approver ? undefined : await ownProducer(session.user);
  const leadId = Number(new URL(request.url).searchParams.get("leadId")) || undefined;
  const items =
    producerId === null
      ? []
      : await db
          .select({
            id: schema.presentation.id,
            leadId: schema.presentation.leadId,
            client: schema.lead.prospectName,
            city: schema.lead.city,
            producerName: schema.producer.name,
            language: schema.presentation.language,
            status: schema.presentation.status,
            error: schema.presentation.error,
            improved: schema.presentation.improved,
            inputTokens: schema.presentation.inputTokens,
            outputTokens: schema.presentation.outputTokens,
            requestedBy: requester.name,
            reviewedBy: reviewer.name,
            reviewedAt: schema.presentation.reviewedAt,
            createdAt: schema.presentation.createdAt,
          })
          .from(schema.presentation)
          .innerJoin(schema.lead, eq(schema.presentation.leadId, schema.lead.id))
          .innerJoin(schema.producer, eq(schema.lead.producerId, schema.producer.id))
          .leftJoin(requester, eq(schema.presentation.requestedBy, requester.id))
          .leftJoin(reviewer, eq(schema.presentation.reviewedBy, reviewer.id))
          .where(and(producerId ? eq(schema.lead.producerId, producerId) : undefined, leadId ? eq(schema.presentation.leadId, leadId) : undefined))
          .orderBy(desc(schema.presentation.createdAt));

  return Response.json({
    items,
    approver,
    pending: approver ? items.filter((i) => i.status === "review").length : 0,
    enabled: generationEnabled(),
  });
}

export async function POST(request: Request) {
  const session = await getSession(request);
  if (!session) return apiError(request, "unauthorized", 401);
  if (!generationEnabled()) return apiError(request, "presentationsDisabled", 503);

  const body = await request.json();
  const languages: ("en" | "ar")[] = (body.languages ?? []).filter((l: string) => l === "en" || l === "ar");
  const website = String(body.website ?? "").trim();
  if (!body.leadId || !languages.length || !/^https?:\/\/\S+\.\S+/.test(website)) return apiError(request, "missingFields", 400);

  const [lead] = await db
    .select({ id: schema.lead.id, producerId: schema.lead.producerId, client: schema.lead.prospectName, cob: schema.lead.cob })
    .from(schema.lead)
    .where(eq(schema.lead.id, Number(body.leadId)));
  if (!lead) return apiError(request, "notFound", 404);
  const producerId = await ownProducer(session.user);
  if (producerId !== undefined && producerId !== lead.producerId) return apiError(request, "forbidden", 403);

  // one deck per lead and language; only a failed one can be generated again
  const existing = await db
    .select({ id: schema.presentation.id, language: schema.presentation.language, status: schema.presentation.status })
    .from(schema.presentation)
    .where(and(eq(schema.presentation.leadId, lead.id), inArray(schema.presentation.language, languages)));
  if (existing.some((p) => p.status !== "failed")) return apiError(request, "presentationExists", 409);

  const text = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim().slice(0, 600) : undefined);
  const brief: Brief = {
    clientName: lead.client,
    website,
    lineOfBusiness: lead.cob,
    industry: text(body.industry),
    locations: text(body.locations),
    currentCover: text(body.currentCover),
    needs: text(body.needs),
    notes: text(body.notes),
  };

  const ids: number[] = [];
  for (const language of languages) {
    const retry = existing.find((p) => p.language === language);
    const values = { brief, status: "generating" as const, error: null, improved: false, requestedBy: session.user.id, reviewedBy: null, reviewedAt: null, updatedAt: new Date() };
    const [row] = retry
      ? await db.update(schema.presentation).set(values).where(eq(schema.presentation.id, retry.id)).returning({ id: schema.presentation.id })
      : await db.insert(schema.presentation).values({ ...values, leadId: lead.id, language }).returning({ id: schema.presentation.id });
    ids.push(row.id);
  }
  after(() => Promise.all(ids.map(runGeneration)));

  return Response.json({ ids }, { status: 201 });
}
