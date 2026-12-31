import Image, { getImageProps } from "next/image";
import type { TestSummary } from "@/lib/api/schemas";
import { homeArtworkSource } from "@/lib/home-artwork";
import { isArtworkPath, isBundledArtworkPath } from "@/lib/test-artwork";

export function CardArtwork({ test, sizes, className, artworkOrigin, eager, preview }: {
  test: TestSummary;
  sizes: string;
  className: string;
  artworkOrigin?: string;
  eager?: boolean;
  preview?: boolean;
}) {
  const thumbnail = test.thumbnailUrl;
  if (!thumbnail) return null;
  const loading = eager ? "eager" : "lazy";
  const responsive = !preview && homeArtworkSource(artworkOrigin, thumbnail, test.slug, "card", test.cardImageWidths);
  if (responsive) {
    const { props } = getImageProps({
      src: responsive.src, alt: "", fill: true, unoptimized: true, loading, className,
    });
    return <picture><img {...props} alt="" srcSet={responsive.srcSet} sizes={sizes} /></picture>;
  }
  const uploaded = isArtworkPath(thumbnail);
  const src = artworkOrigin && uploaded ? `${artworkOrigin}${thumbnail}?revalidate=true` : thumbnail;
  return <Image src={src} alt="" fill sizes={sizes} loading={loading} className={className}
    unoptimized={preview || uploaded || isBundledArtworkPath(thumbnail)} />;
}
