import { eq } from "drizzle-orm";
import { DEFAULT_THRESHOLDS, type PresentationThresholds } from "@/lib/presentations";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";

const KEY = "presentationThresholds";

export async function getThresholds(): Promise<PresentationThresholds> {
  const [row] = await db.select({ value: schema.appSetting.value }).from(schema.appSetting).where(eq(schema.appSetting.key, KEY));
  return (row?.value as PresentationThresholds | undefined) ?? DEFAULT_THRESHOLDS;
}

export async function setThresholds(value: PresentationThresholds) {
  await db
    .insert(schema.appSetting)
    .values({ key: KEY, value })
    .onConflictDoUpdate({ target: schema.appSetting.key, set: { value, updatedAt: new Date() } });
}

/** A lead's amounts and exception, as numbers. */
export async function leadSize(leadId: number) {
  const [row] = await db
    .select({ estimatedPremium: schema.lead.estimatedPremium, commission: schema.lead.commission, presentationAllowed: schema.lead.presentationAllowed })
    .from(schema.lead)
    .where(eq(schema.lead.id, leadId));
  return row && { estimatedPremium: Number(row.estimatedPremium), commission: row.commission === null ? null : Number(row.commission), presentationAllowed: row.presentationAllowed };
}
