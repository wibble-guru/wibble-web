import type { Metadata } from "next";
import { absoluteUrl, SITE_NAME } from "./site";
import previews from "./share-previews.generated.json";

export const sharePreviews = previews;
type SharePreview = (typeof sharePreviews)[number];

export function sharePreviewFor(slug: string) {
  return sharePreviews.find((preview) => preview.slug === slug);
}

export function sharePreviewImage({ imagePath, version, alt }: SharePreview) {
  return {
    url: absoluteUrl(`${imagePath}?v=${version}`),
    width: 1200,
    height: 630,
    type: "image/jpeg",
    alt,
  };
}

export function shareMetadata(preview: SharePreview): Metadata {
  const { title, description, gamePath } = preview;
  const url = absoluteUrl(gamePath);
  const images = [sharePreviewImage(preview)];
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: "website", locale: "ko_KR", siteName: SITE_NAME, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
