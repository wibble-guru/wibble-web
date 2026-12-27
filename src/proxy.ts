import { NextResponse, type NextRequest } from "next/server";
import { PREVIEW_COOKIE, validPreviewSession } from "@/lib/preview";
import { SHARE_TARGET_HEADER, sharedTestSlug } from "@/lib/share-path";
import { sharePreviewFor, sharePreviews } from "@/lib/share-preview";

const ADMIN_COOKIE = "wibble_admin";
const assets = new Set(["/wibble-logo.png", "/wibble-gate-pc.svg", "/wibble-gate-mobile.svg", "/favicon.ico", "/icon.png", "/apple-icon.png", ...sharePreviews.map((preview) => preview.imagePath)]);

function privateResponse(response: NextResponse) {
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (assets.has(pathname) || (pathname === "/_next/image" && request.nextUrl.searchParams.get("url") === "/wibble-logo.png")) {
    return NextResponse.next();
  }
  if (pathname === "/access" || pathname === "/access/enter" || sharePreviews.some((preview) => pathname === preview.gatePath) ||
      (pathname === "/api/revalidate" && request.method === "POST")) {
    return privateResponse(NextResponse.next());
  }

  if (!validPreviewSession(request.cookies.get(PREVIEW_COOKIE)?.value)) {
    if (pathname.startsWith("/api/") || pathname === "/_next/image" || !["GET", "HEAD"].includes(request.method)) {
      return privateResponse(new NextResponse(null, { status: 401 }));
    }
    const slug = sharedTestSlug(pathname);
    const preview = slug && sharePreviewFor(slug);
    if (preview) {
      // 중첩 쿼리를 rewrite 주소에 넣으면 결과의 &와 반복 태그가 분리된다.
      const headers = new Headers(request.headers);
      headers.set(SHARE_TARGET_HEADER, pathname + search);
      return privateResponse(NextResponse.rewrite(new URL(preview.gatePath, request.url), { request: { headers } }));
    }
    const url = new URL("/access", request.url);
    if (pathname !== "/" || search) url.searchParams.set("next", pathname + search);
    return privateResponse(NextResponse.redirect(url));
  }

  // 입장 쿠키는 어드민 권한을 부여하지 않는다. 서명과 만료는 각 화면의 requireAdmin()이 검사한다.
  if ((pathname === "/admin" || pathname.startsWith("/admin/")) &&
      pathname !== "/admin/login" && !request.cookies.has(ADMIN_COOKIE)) {
    return privateResponse(NextResponse.redirect(new URL("/admin/login", request.url)));
  }
  return privateResponse(NextResponse.next());
}

export const config = {
  matcher: ["/((?!_next/static/).*)"],
};
