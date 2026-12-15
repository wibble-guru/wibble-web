import { isAdmin } from "@/lib/admin/session";
import { serveArtwork } from "@/lib/api/artwork";
import { artworkPath } from "@/lib/test-artwork";

export async function GET(_request: Request, { params }: RouteContext<"/admin/artwork/[slug]/[slot]/[version]">) {
  const token = process.env.WIBBLE_ADMIN_TOKEN;
  if (!token || !(await isAdmin())) return serveArtwork(null);

  const { slug, slot, version } = await params;
  const path = artworkPath(slug, slot, version);
  return serveArtwork(path && path.replace("/api/", "/api/admin/"), { token });
}
