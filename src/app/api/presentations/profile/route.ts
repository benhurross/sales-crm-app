import { apiError } from "@/server/api-error";
import { renderProfile } from "@/server/presentations/render";
import { getSession } from "@/server/session";

/** The ready-made AP Plus Company Profile, for clients without a website. No Claude call, no approval. */
export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) return apiError(request, "unauthorized", 401);
  const params = new URL(request.url).searchParams;
  const language = params.get("language") === "ar" ? "ar" : "en";
  const city = params.get("city")?.slice(0, 40) || (language === "ar" ? "جدة" : "Jeddah");

  const file = await renderProfile({ language, city, date: new Date() });
  const name = language === "ar" ? "APPLUS الملف التعريفي.pptx" : "APPLUS Company Profile.pptx";
  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(name)}`,
    },
  });
}
