import { and, eq } from "drizzle-orm";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";
import { getSession } from "@/server/session";
import { apiError } from "@/server/api-error";
import { leadInYear, targetFor, yearParam } from "@/server/years";

export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) return apiError(request, "unauthorized", 401);

  const year = yearParam(request);
  let producerFilter: number | undefined;
  if (session.user.role === "salesman") {
    const [myProducer] = await db
      .select({ id: schema.producer.id })
      .from(schema.producer)
      .where(eq(schema.producer.userId, session.user.id))
      .limit(1);
    if (!myProducer) return Response.json({ leads: [], producers: [] });
    producerFilter = myProducer.id;
  }

  const leadsQuery = db
    .select({
      producerId: schema.lead.producerId,
      producerCode: schema.producer.code,
      producerName: schema.producer.name,
      status: schema.lead.status,
      estimatedPremium: schema.lead.estimatedPremium,
      bor: schema.lead.bor,
      policyDate: schema.lead.policyDate,
    })
    .from(schema.lead)
    .leftJoin(schema.producer, eq(schema.lead.producerId, schema.producer.id));

  const leads = await leadsQuery.where(and(leadInYear(year), producerFilter ? eq(schema.lead.producerId, producerFilter) : undefined));

  const producersQuery = db
    .select({
      id: schema.producer.id,
      code: schema.producer.code,
      name: schema.producer.name,
      annualTarget: targetFor(year),
    })
    .from(schema.producer)
    .orderBy(schema.producer.name);
  const producers = producerFilter
    ? await producersQuery.where(eq(schema.producer.id, producerFilter))
    : await producersQuery;

  return Response.json({ leads, producers });
}
