import { type NextRequest, NextResponse } from "next/server";
import { request } from "@/lib/api/client";
import { isLaunchTicket, launchSlug } from "@/lib/game-launch";
import { PREVIEW_COOKIE, validPreviewSession } from "@/lib/preview";

const headers = { "Cache-Control": "private, no-store" };
const reject = (status: number) => new Response(null, { status, headers });

export async function POST(req: NextRequest) {
  if (req.headers.get("origin") !== req.nextUrl.origin) return reject(403);
  if (!validPreviewSession(req.cookies.get(PREVIEW_COOKIE)?.value)) return reject(401);
  const input = await req.json().catch(() => null);
  const slug = launchSlug(input?.origin);
  if (!slug) return reject(400);

  try {
    const response = await request("/api/preview/launch", { method: "POST", preview: true, body: { slug } });
    if (response.status !== 200) return reject(503);
    const launch = await response.json();
    if (launch.slug !== slug || !isLaunchTicket(launch.ticket)) return reject(503);
    return NextResponse.json({ ticket: launch.ticket }, { headers });
  } catch {
    return reject(503);
  }
}
