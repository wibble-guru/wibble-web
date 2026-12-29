import { NextResponse, type NextRequest } from "next/server";

const ADMIN_COOKIE = "wibble_admin";

function privateResponse(response: NextResponse) {
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/admin") && pathname !== "/admin/login" && !request.cookies.has(ADMIN_COOKIE)) {
    return privateResponse(NextResponse.redirect(new URL("/admin/login", request.url)));
  }
  return privateResponse(NextResponse.next());
}

export const config = {
  matcher: ["/admin/:path*", "/api/revalidate"],
};
