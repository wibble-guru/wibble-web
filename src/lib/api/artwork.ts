import "server-only";
import { artworkMimeTypes } from "@/lib/test-artwork";
import { request } from "./client";

const privateHeaders = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };

export async function serveArtwork(path: string | null, token?: string) {
  if (!path) return new Response(null, { status: 404, headers: privateHeaders });

  try {
    const upstream = await request(path, { token, accept: "image/webp, image/png, image/jpeg" });
    if (!upstream.ok) {
      const status = [401, 403, 404].includes(upstream.status) ? 404 : 502;
      return new Response(null, { status, headers: privateHeaders });
    }

    const type = upstream.headers.get("Content-Type");
    if (!type || !artworkMimeTypes.has(type)) {
      return new Response(null, { status: 502, headers: privateHeaders });
    }
    return new Response(upstream.body, { headers: { ...privateHeaders, "Content-Type": type } });
  } catch {
    return new Response(null, { status: 502, headers: privateHeaders });
  }
}
