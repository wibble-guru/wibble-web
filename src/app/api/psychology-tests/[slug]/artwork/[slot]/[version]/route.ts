import { serveArtwork } from "@/lib/api/artwork";
import { artworkPath } from "@/lib/test-artwork";

export async function GET(_request: Request, { params }: RouteContext<"/api/psychology-tests/[slug]/artwork/[slot]/[version]">) {
  const { slug, slot, version } = await params;
  return serveArtwork(artworkPath(slug, slot, version));
}
