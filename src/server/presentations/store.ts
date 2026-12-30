import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { and, eq, lt } from "drizzle-orm";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";
import { GenerationError, generateDeck, type Brief } from "./generate";

const DEFAULT_APPROVERS = "projects@applus.com.sa,alhassan.alsayed@applus.com.sa";

/** Who may review, improve and approve decks: `PRESENTATION_APPROVERS`, a comma-separated list of emails. */
export function isApprover(email: string): boolean {
  const list = (process.env.PRESENTATION_APPROVERS ?? DEFAULT_APPROVERS).split(",").map((e) => e.trim().toLowerCase());
  return list.includes(email.toLowerCase());
}

/** Generation can run only with Claude credentials on the server. */
export const generationEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);

const dir = () => path.join(process.cwd(), process.env.STORAGE_DIR ?? "storage", "presentations");

/** The draft Claude built, or the approver's improved version. */
export const deckPath = (id: number, version: "draft" | "improved") => path.join(dir(), `${id}-${version}.pptx`);

export async function saveDeck(id: number, version: "draft" | "improved", file: Buffer) {
  await mkdir(dir(), { recursive: true });
  await writeFile(deckPath(id, version), file);
}

export const readDeck = (id: number, improved: boolean) => readFile(deckPath(id, improved ? "improved" : "draft"));

/** Generation runs inside the server process; a restart leaves a deck "generating" forever, so it is failed after 30 minutes. */
export async function failStaleGenerations() {
  await db
    .update(schema.presentation)
    .set({ status: "failed", error: "Generation was interrupted. Try again.", updatedAt: new Date() })
    .where(and(eq(schema.presentation.status, "generating"), lt(schema.presentation.updatedAt, new Date(Date.now() - 30 * 60_000))));
}

/** Builds one deck and records the result; runs after the request that started it has been answered. */
export async function runGeneration(id: number) {
  const [row] = await db
    .select({ language: schema.presentation.language, brief: schema.presentation.brief, city: schema.lead.city })
    .from(schema.presentation)
    .innerJoin(schema.lead, eq(schema.presentation.leadId, schema.lead.id))
    .where(eq(schema.presentation.id, id));
  try {
    const deck = await generateDeck(row.brief as Brief, row.language, row.city);
    await saveDeck(id, "draft", deck.file);
    await db
      .update(schema.presentation)
      .set({ status: "review", error: null, inputTokens: deck.inputTokens, outputTokens: deck.outputTokens, updatedAt: new Date() })
      .where(eq(schema.presentation.id, id));
  } catch (err) {
    console.error(`Presentation ${id} failed:`, err);
    const message = err instanceof Error ? err.message : String(err);
    await db
      .update(schema.presentation)
      .set({
        status: "failed",
        error: message.slice(0, 500),
        // a failed generation is billed too, so record what it spent
        ...(err instanceof GenerationError && { inputTokens: err.inputTokens, outputTokens: err.outputTokens }),
        updatedAt: new Date(),
      })
      .where(eq(schema.presentation.id, id));
  }
}
