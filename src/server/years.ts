import { and, gte, lt, sql } from "drizzle-orm";
import * as schema from "@/server/db/schema";

/** The `year` query parameter, or the current year. */
export const yearParam = (request: Request) => Number(new URL(request.url).searchParams.get("year")) || new Date().getFullYear();

/** In a query on producers: their annual target for `year`, "0" when none is set. */
// written out in full: drizzle leaves column names unqualified when a query has one table
export const targetFor = (year: number) =>
  sql<string>`coalesce((select t.annual_target from producer_target t where t.producer_id = "producer"."id" and t.year = ${year}), 0)::text`;

/** Leads whose policy date, and so whose production, falls in `year`. */
export const leadInYear = (year: number) =>
  and(gte(schema.lead.policyDate, `${year}-01-01`), lt(schema.lead.policyDate, `${year + 1}-01-01`));
