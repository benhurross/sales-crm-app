import { eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { apiError } from "@/server/api-error";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";
import { isApprover, readDeck, saveDeck } from "@/server/presentations/store";
import { getSession } from "@/server/session";

const PPTX = "application/vnd.openxmlformats-officedocument.presentationml.presentation";
const MAX_UPLOAD = 50 * 1024 * 1024;

async function load(id: number) {
  const [row] = await db
    .select({
      status: schema.presentation.status,
      language: schema.presentation.language,
      improved: schema.presentation.improved,
      client: schema.lead.prospectName,
      producerUserId: schema.producer.userId,
    })
    .from(schema.presentation)
    .innerJoin(schema.lead, eq(schema.presentation.leadId, schema.lead.id))
    .innerJoin(schema.producer, eq(schema.lead.producerId, schema.producer.id))
    .where(eq(schema.presentation.id, id));
  return row;
}

/** Approvers download any built deck; everyone else only approved decks, salesmen only their own. */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/presentations/[id]/file">) {
  const session = await getSession(request);
  if (!session) return apiError(request, "unauthorized", 401);
  const id = Number((await ctx.params).id);
  const row = await load(id);
  if (!row) return apiError(request, "notFound", 404);

  const approver = isApprover(session.user.email);
  const own = session.user.role !== "salesman" || row.producerUserId === session.user.id;
  const ready = approver ? row.status === "review" || row.status === "approved" : row.status === "approved" && own;
  if (!ready) return apiError(request, "forbidden", 403);

  const file = await readDeck(id, row.improved);
  const name = `${row.client.replace(/[\\/:*?"<>|]/g, "")} - APPLUS proposal (${row.language.toUpperCase()}).pptx`;
  return new Response(new Uint8Array(file), {
    headers: { "Content-Type": PPTX, "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(name)}` },
  });
}

/** An approver uploads an improved version of a deck awaiting review; it replaces the draft for download. */
export async function PUT(request: NextRequest, ctx: RouteContext<"/api/presentations/[id]/file">) {
  const session = await getSession(request);
  if (!session) return apiError(request, "unauthorized", 401);
  if (!isApprover(session.user.email)) return apiError(request, "forbidden", 403);
  const id = Number((await ctx.params).id);
  const row = await load(id);
  if (!row) return apiError(request, "notFound", 404);
  if (row.status !== "review") return apiError(request, "invalidStatus", 409);

  const file = (await request.formData()).get("file");
  if (!(file instanceof File) || !file.name.toLowerCase().endsWith(".pptx") || file.size > MAX_UPLOAD)
    return apiError(request, "pptxRequired", 400);
  await saveDeck(id, "improved", Buffer.from(await file.arrayBuffer()));
  await db.update(schema.presentation).set({ improved: true, updatedAt: new Date() }).where(eq(schema.presentation.id, id));
  return Response.json({ ok: true });
}
