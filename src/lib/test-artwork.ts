import { ID_PATTERN, isValidId } from "@/lib/ids";

export const SATOORI_ARTWORK = {
  slug: "satoori-exam",
  card: "/artwork/satoori-exam/poster.webp",
  banner: "/artwork/satoori-exam/banner.webp",
} as const;

export function isBundledArtworkPath(path: unknown): boolean {
  return path === SATOORI_ARTWORK.card || path === SATOORI_ARTWORK.banner;
}

export const artworkSlots = ["card", "banner"] as const;
export type ArtworkSlot = (typeof artworkSlots)[number];

export const artworkMimeTypes: ReadonlySet<string> = new Set(["image/jpeg", "image/png", "image/webp"]);
export const artworkMaxBytes = 1024 * 1024;

const VERSION_PATTERN = /^[a-f0-9]{64}$/;
const PUBLIC_PREFIX = "/api/psychology-tests/";
const ADMIN_PREFIX = "/admin/artwork/";
const matchPublicArtwork = /^\/api\/psychology-tests\/([^/]+)\/artwork\/(card|banner)\/([a-f0-9]{64})$/;

export function isArtworkPath(path: unknown, expectedSlug?: string, expectedSlot?: ArtworkSlot): path is string {
  if (typeof path !== "string") return false;
  const match = matchPublicArtwork.exec(path);
  if (!match || !ID_PATTERN.test(match[1])) return false;
  const [, slug, slot] = match;
  return (!expectedSlug || slug === expectedSlug) && (!expectedSlot || slot === expectedSlot);
}

export function artworkPath(slug: string, slot: string, version: string) {
  if (!isValidId(slug) || (slot !== "card" && slot !== "banner") || !VERSION_PATTERN.test(version)) {
    return null;
  }
  return `${PUBLIC_PREFIX}${slug}/artwork/${slot}/${version}`;
}

export function adminArtworkPreview(path: string | null | undefined, slug: string, slot: ArtworkSlot) {
  if (!isArtworkPath(path, slug, slot)) return null;
  return `${ADMIN_PREFIX}${slug}/${slot}/${path.split("/").at(-1)}`;
}

export function artworkFileError(file: File) {
  if (file.size === 0 || !artworkMimeTypes.has(file.type)) return "WebP, PNG, JPEG 이미지 파일을 선택해 주세요.";
  if (file.size > artworkMaxBytes) return "이미지는 파일 하나당 최대 1 MiB까지 올릴 수 있어요.";
  return null;
}
