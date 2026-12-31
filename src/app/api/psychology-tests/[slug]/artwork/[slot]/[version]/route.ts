import { serveArtwork } from "@/lib/api/artwork";
import { artworkPath } from "@/lib/test-artwork";

export async function GET(request: Request, { params }: RouteContext<"/api/psychology-tests/[slug]/artwork/[slot]/[version]">) {
  const { slug, slot, version } = await params;
  const variant = new URL(request.url).searchParams.get("variant");
  return serveArtwork(artworkPath(slug, slot, version), { variant, validator: request.headers.get("if-none-match") });
}
