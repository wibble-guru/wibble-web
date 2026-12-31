import "server-only";
import { artworkVariant } from "@/lib/responsive-artwork";
import { artworkMimeTypes } from "@/lib/test-artwork";
import { request } from "./client";

const privateHeaders = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };

export async function serveArtwork(path: string | null, { token, variant, validator }: {
  token?: string;
  validator?: string | null;
  variant?: string | null;
} = {}) {
  if (!path) return new Response(null, { status: 404, headers: privateHeaders });

  try {
    const upstream = await request(path, {
      token, accept: "image/webp, image/png, image/jpeg",
      ifNoneMatch: !token && validator && /^"[a-f0-9]{64}"$/.test(validator) ? validator : undefined,
      query: { revalidate: token ? undefined : "true", variant: artworkVariant(variant ?? null) },
    });
    const etag = upstream.headers.get("etag");
    const headers = !token && etag && /^"[a-f0-9]{64}"$/.test(etag)
      ? { ...privateHeaders, "Cache-Control": "private, no-cache, must-revalidate", ETag: etag }
      : privateHeaders;
    if (!token && upstream.status === 304 && etag && etag === validator) {
      return new Response(null, { status: 304, headers });
    }
    if (!upstream.ok) {
      const status = [401, 403, 404].includes(upstream.status) ? 404 : 502;
      return new Response(null, { status, headers: privateHeaders });
    }

    const type = upstream.headers.get("Content-Type");
    if (!type || !artworkMimeTypes.has(type)) {
      return new Response(null, { status: 502, headers: privateHeaders });
    }
    return new Response(upstream.body, { headers: { ...headers, "Content-Type": type } });
  } catch {
    return new Response(null, { status: 502, headers: privateHeaders });
  }
}
