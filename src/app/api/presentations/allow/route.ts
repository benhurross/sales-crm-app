import { eq } from "drizzle-orm";
import { hasRole } from "@/lib/permissions";
import { apiError } from "@/server/api-error";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";
import { getSession } from "@/server/session";

/** An admin allows, or stops allowing, a tailored presentation for a lead below the thresholds. */
export async function POST(request: Request) {
  const session = await getSession(request);
  if (!session) return apiError(request, "unauthorized", 401);
  if (!hasRole(session.user.role, "admin")) return apiError(request, "forbidden", 403);

  const { leadId, allowed } = await request.json();
  const [row] = await db
    .update(schema.lead)
    .set({ presentationAllowed: Boolean(allowed), updatedAt: new Date() })
    .where(eq(schema.lead.id, Number(leadId)))
    .returning({ id: schema.lead.id });
  if (!row) return apiError(request, "notFound", 404);
  return Response.json({ allowed: Boolean(allowed) });
}
