import type { NextRequest } from "next/server";
import { hasRole } from "@/lib/permissions";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";
import { getSession } from "@/server/session";
import { apiError } from "@/server/api-error";

export async function PUT(request: NextRequest, ctx: RouteContext<"/api/targets/[id]">) {
  const session = await getSession(request);
  if (!session) return apiError(request, "unauthorized", 401);
  if (!hasRole(session.user.role, "manager"))
    return apiError(request, "forbidden", 403);

  const { id } = await ctx.params;
  const { year, annualTarget } = await request.json();
  if (!Number.isInteger(year)) return apiError(request, "missingFields", 400);

  const values = { producerId: Number(id), year, annualTarget: annualTarget || "0" };
  const [row] = await db
    .insert(schema.producerTarget)
    .values(values)
    .onConflictDoUpdate({ target: [schema.producerTarget.producerId, schema.producerTarget.year], set: { annualTarget: values.annualTarget } })
    .returning();

  if (!row) return apiError(request, "notFound", 404);
  return Response.json(row);
}
