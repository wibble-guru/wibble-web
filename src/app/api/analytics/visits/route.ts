import { z } from "zod";
import { referrerSources } from "@/lib/analytics";
import { apiPost } from "@/lib/api/client";
import { ID_PATTERN } from "@/lib/ids";

const visit = z.strictObject({
  entryId: z.uuidv4(), visitorId: z.uuidv4(), sessionId: z.uuidv4(),
  page: z.enum(["SITE", "DETAIL", "RESULT"]), device: z.enum(["MOBILE", "DESKTOP"]),
  campaign: z.string().regex(/^[a-z0-9-]{3,48}$/).optional(),
  referrerSource: z.enum(referrerSources).optional(),
  slug: z.string().regex(ID_PATTERN).optional(), refCode: z.uuidv4().optional(),
}).refine(v => (v.page === "SITE") === !v.slug);

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) return new Response(null, { status: 415 });
  const body = visit.safeParse(await request.json().catch(() => null));
  if (!body.success) return new Response(null, { status: 400 });
  try {
    await apiPost("/api/analytics/visits", body.data, true);
    return new Response(null, { status: 204 });
  } catch {
    return new Response(null, { status: 502 });
  }
}
