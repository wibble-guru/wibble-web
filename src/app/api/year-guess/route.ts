import { NextResponse, type NextRequest } from "next/server";
import { request } from "@/lib/api/client";
import { feedbackBody } from "@/lib/year-feedback";
import { previewClient } from "@/lib/preview";

export async function GET() {
  try {
    const result = await request("/api/year-guess/model", { preview: true });
    if (result.ok) return Response.json(await result.json(), { headers: { "Cache-Control": "private, no-store" } });
  } catch { /* 보정 자료가 없어도 게임을 시작한다. */ }
  return Response.json({});
}

export async function POST(req: NextRequest) {
  const cookie = "wibble_year_feedback";
  const previous = req.cookies.get(cookie)?.value;
  const session = previous || crypto.randomUUID();
  if (req.headers.get("sec-fetch-site") === "cross-site" ||
      !req.headers.get("content-type")?.startsWith("application/json")) return new Response(null, { status: 403 });
  const body = feedbackBody.safeParse(await req.json().catch(() => null));
  if (!body.success) return new Response(null, { status: 400 });
  try {
    const res = await request("/api/year-guess/feedback", {
      preview: true, method: "POST",
      body: { play: body.data.play, guard: previewClient("year-guess:" + session), ...body.data.response },
    });
    const response = new NextResponse(null, { status: [204,400,409,429].includes(res.status) ? res.status : 502 });
    if (!previous && res.status === 204) {
      response.cookies.set(cookie, session, {
        httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict",
        path: "/api/year-guess", maxAge: 86400,
      });
    }
    return response;
  } catch {
    return new Response(null, { status: 502 });
  }
}
