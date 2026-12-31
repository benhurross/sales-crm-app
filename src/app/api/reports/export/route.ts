import { and, eq } from "drizzle-orm";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";
import { generateExcel } from "@/server/exports/excel";
import { generateDashboardPdf } from "@/server/exports/dashboard-pdf";
import { generatePdf } from "@/server/exports/pdf";
import { loadDashboardData } from "@/server/dashboard-data";
import { buildProducerReport, summarizeReport, type ReportLead } from "@/lib/reports";
import { getSession } from "@/server/session";
import { apiError } from "@/server/api-error";
import { localeFromRequest } from "@/i18n/server";
import { exportLanguage } from "@/server/exports/letterhead";
import { leadInYear, targetFor, yearParam } from "@/server/years";
import { producersInYear, yearTarget } from "@/lib/dashboard";

export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) return apiError(request, "unauthorized", 401);

  const url = new URL(request.url);
  const type = url.searchParams.get("type") ?? "excel";
  const from = url.searchParams.get("from") ?? undefined;
  const to = url.searchParams.get("to") ?? undefined;
  const producerParam = url.searchParams.get("producer") ?? undefined;
  const statusParam = url.searchParams.get("status") ?? undefined;
  const year = yearParam(request);
  const lang = exportLanguage(localeFromRequest(request));
  const pdfResponse = async (generate: () => Promise<Buffer>, filename: string) => {
    try {
      const pdf = await generate();
      return new Response(new Uint8Array(pdf), {
        headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${filename}"` },
      });
    } catch (err) {
      console.error(err);
      return apiError(request, "pdfFailed", 500, { reason: (err as Error).message.split("\n")[0] });
    }
  };

  if (type === "dashboard") {
    const data = await loadDashboardData(session.user, year);
    const producerId = producerParam ? Number(producerParam) : undefined;
    const producer = data.producers.find((p) => p.id === producerId)?.name;
    return pdfResponse(
      () => generateDashboardPdf(data, { year, from, to, status: statusParam, producer, producerId }, lang),
      "sales-performance-report.pdf",
    );
  }

  let producerFilter: number | undefined;
  if (session.user.role === "salesman") {
    const [myProducer] = await db
      .select({ id: schema.producer.id })
      .from(schema.producer)
      .where(eq(schema.producer.userId, session.user.id))
      .limit(1);
    if (!myProducer) return apiError(request, "noProducerProfile", 404);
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

  let leads = await leadsQuery.where(and(leadInYear(year), producerFilter ? eq(schema.lead.producerId, producerFilter) : undefined));
  const withLeads = new Set(leads.map((l) => l.producerId));

  if (from) leads = leads.filter((l) => l.policyDate >= from);
  if (to) leads = leads.filter((l) => l.policyDate <= to);
  if (producerParam) leads = leads.filter((l) => l.producerId === Number(producerParam));
  if (statusParam) leads = leads.filter((l) => l.status === statusParam);

  const producers = await db
    .select({
      id: schema.producer.id,
      code: schema.producer.code,
      name: schema.producer.name,
      annualTarget: targetFor(year),
      employmentStatus: schema.producer.employmentStatus,
      leavingDate: schema.producer.leavingDate,
    })
    .from(schema.producer)
    .orderBy(schema.producer.name)
    .then((all) => producersInYear(all, year, withLeads).map((p) => ({ ...p, annualTarget: String(yearTarget(p, year)) })));

  const rows = buildProducerReport(
    leads as ReportLead[],
    producers.filter((p) => (!producerParam || p.id === Number(producerParam)) && (!producerFilter || p.id === producerFilter)),
  );
  const summary = summarizeReport(rows);

  const producerName = producerParam
    ? producers.find((p) => p.id === Number(producerParam))?.name
    : undefined;

  const filters = { year, from, to, producer: producerName, status: statusParam };

  if (type === "pdf") return pdfResponse(() => generatePdf(rows, summary, filters, lang), "sales-report.pdf");

  const excel = await generateExcel(rows, summary, filters, lang);
  return new Response(new Uint8Array(excel), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="sales-report.xlsx"',
    },
  });
}
