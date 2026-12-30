import { hasRole } from "@/lib/permissions";
import { apiError } from "@/server/api-error";
import { getThresholds, setThresholds } from "@/server/presentations/thresholds";
import { getSession } from "@/server/session";

export async function GET(request: Request) {
  const session = await getSession(request);
  if (!session) return apiError(request, "unauthorized", 401);
  return Response.json(await getThresholds());
}

export async function PUT(request: Request) {
  const session = await getSession(request);
  if (!session) return apiError(request, "unauthorized", 401);
  if (!hasRole(session.user.role, "admin")) return apiError(request, "forbidden", 403);

  const body = await request.json();
  const premium = Number(body.premium);
  const commission = Number(body.commission);
  if (!(premium >= 0) || !(commission >= 0)) return apiError(request, "missingFields", 400);
  await setThresholds({ premium, commission });
  return Response.json({ premium, commission });
}
