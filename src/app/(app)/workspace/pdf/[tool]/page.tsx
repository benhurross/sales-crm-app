import { notFound } from "next/navigation";
import { TOOLS, type ToolKey } from "../_components/tools";
import { ToolPage } from "./tool-page";

export default async function PdfToolPage({ params }: { params: Promise<{ tool: string }> }) {
  const { tool } = await params;
  if (!TOOLS.includes(tool as ToolKey)) notFound();
  return <ToolPage tool={tool as ToolKey} />;
}
