import type { NextRequest } from "next/server";
import { request } from "@/lib/api/client";
import { feedbackBody } from "@/lib/year-feedback";
import { PREVIEW_COOKIE, previewClient, validPreviewSession } from "@/lib/preview";

export async function GET(req: NextRequest) {
  if (!validPreviewSession(req.cookies.get(PREVIEW_COOKIE)?.value)) return new Response(null, { status: 401 });
  try {
    const result = await request("/api/year-guess/model", { preview: true });
    if (result.ok) return Response.json(await result.json(), { headers: { "Cache-Control": "private, no-store" } });
  } catch { /* 보정 자료가 없어도 게임을 시작한다. */ }
  return Response.json({});
}

export async function POST(req: NextRequest) {
  const session = req.cookies.get(PREVIEW_COOKIE)?.value;
  if (!session || !validPreviewSession(session)) return new Response(null, { status: 401 });
  if (req.headers.get("sec-fetch-site") === "cross-site" ||
      !req.headers.get("content-type")?.startsWith("application/json")) return new Response(null, { status: 403 });
  const body = feedbackBody.safeParse(await req.json().catch(() => null));
  if (!body.success) return new Response(null, { status: 400 });
  try {
    const res = await request("/api/year-guess/feedback", {
      preview: true, method: "POST",
      body: { play: body.data.play, guard: previewClient("year-guess:" + session), ...body.data.response },
    });
    return new Response(null, { status: [204,400,409,429].includes(res.status) ? res.status : 502 });
  } catch {
    return new Response(null, { status: 502 });
  }
}
