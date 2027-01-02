import { z } from "zod";
import { apiPost } from "@/lib/api/client";
import { ID_PATTERN } from "@/lib/ids";

const card = z.strictObject({
  cardId: z.uuidv4(), visitorId: z.uuidv4(), entryId: z.uuidv4().optional(),
  source: z.string().regex(ID_PATTERN), target: z.string().regex(ID_PATTERN),
  placement: z.enum(["DETAIL", "RESULT"]), slot: z.int().min(1).max(4), clicked: z.boolean(),
}).refine(v => v.source !== v.target && (!v.entryId || v.clicked) && (v.slot < 4 || v.placement === "RESULT"));

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) return new Response(null, { status: 415 });
  const body = card.safeParse(await request.json().catch(() => null));
  if (!body.success) return new Response(null, { status: 400 });
  try {
    await apiPost("/api/analytics/recommendations", body.data, true);
    return new Response(null, { status: 204 });
  } catch {
    return new Response(null, { status: 502 });
  }
}
