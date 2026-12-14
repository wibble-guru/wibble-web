import { NextResponse, type NextRequest } from "next/server";
import { request } from "@/lib/api/client";
import { createPreviewSession, PREVIEW_COOKIE, PREVIEW_SECONDS, previewClient, previewDestination } from "@/lib/preview";

export async function POST(req: NextRequest) {
  const { origin } = req.nextUrl;
  if (req.headers.get("origin") !== origin) return new Response(null, { status: 403 });
  if (!req.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")) {
    return new Response(null, { status: 415 });
  }

  const form = await req.formData();
  const code = form.get("code");
  const next = previewDestination(form.get("next"));
  function retry(reason: string) {
    const url = new URL("/access", origin);
    if (next !== "/") url.searchParams.set("next", next);
    url.searchParams.set("error", reason);
    return NextResponse.redirect(url, 303);
  }
  if (typeof code !== "string" || !/^[0-9]{1,32}$/.test(code)) return retry("invalid");

  try {
    // Vercel이 덮어쓰는 주소만 신뢰한다. 원본 IP는 API나 Redis에 보내지 않는다.
    const address = process.env.NODE_ENV === "development" ? "local" : req.headers.get("x-forwarded-for");
    if (!address) return retry("unavailable");
    const result = await request("/api/preview/access", {
      method: "POST",
      preview: true,
      body: { code, client: previewClient(address) },
    });
    if (result.status === 429) return retry("limited");
    if (result.status === 403) return retry("invalid");
    if (result.status !== 204) return retry("unavailable");

    const response = NextResponse.redirect(new URL(next, origin), 303);
    response.cookies.set(PREVIEW_COOKIE, createPreviewSession(), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: PREVIEW_SECONDS,
    });
    return response;
  } catch {
    return retry("unavailable");
  }
}
