import { and, eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { apiError } from "@/server/api-error";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";
import { isApprover } from "@/server/presentations/store";
import { getSession } from "@/server/session";

/** An approver releases a deck awaiting review, as built or as improved, to the salesman. */
export async function POST(request: NextRequest, ctx: RouteContext<"/api/presentations/[id]/approve">) {
  const session = await getSession(request);
  if (!session) return apiError(request, "unauthorized", 401);
  if (!isApprover(session.user.email)) return apiError(request, "forbidden", 403);
  const id = Number((await ctx.params).id);

  const [row] = await db
    .update(schema.presentation)
    .set({ status: "approved", reviewedBy: session.user.id, reviewedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(schema.presentation.id, id), eq(schema.presentation.status, "review")))
    .returning({ id: schema.presentation.id });
  if (!row) return apiError(request, "invalidStatus", 409);
  return Response.json({ ok: true });
}
