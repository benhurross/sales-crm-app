import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";

/** About 10,000 tokens: plenty for a client brief, and a cap on what one deck can cost. */
export const MAX_CONTENT = 40_000;

/** The file types a salesman can upload as the deck's content. */
export const CONTENT_TYPES = [".docx", ".pdf", ".txt"];

/** The text of an uploaded Word, PDF or text file; undefined for any other type. */
export async function fileText(file: File): Promise<string | undefined> {
  const name = file.name.toLowerCase();
  const data = Buffer.from(await file.arrayBuffer());
  if (name.endsWith(".txt")) return data.toString("utf8");
  if (name.endsWith(".docx")) return (await mammoth.extractRawText({ buffer: data })).value;
  if (name.endsWith(".pdf")) return (await extractText(await getDocumentProxy(new Uint8Array(data)), { mergePages: true })).text;
}
