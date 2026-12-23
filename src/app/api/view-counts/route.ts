import { z } from "zod";
import { apiGet, ApiRequestError } from "@/lib/api/client";
import { ID_PATTERN } from "@/lib/ids";

const schema = z.record(z.string().regex(ID_PATTERN), z.number().int().nonnegative());
const headers = { "Cache-Control": "private, no-store" };

export async function GET() {
  try {
    return Response.json(await apiGet("/api/psychology-view-counts", schema), { headers });
  } catch (error) {
    return new Response(null, { status: error instanceof ApiRequestError ? error.status ?? 502 : 502, headers });
  }
}
