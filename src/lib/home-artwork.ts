import { isArtworkPath, type ArtworkSlot } from "@/lib/test-artwork";

// Match only versions with pre-encoded WebP variants in the public artwork API.
const WIDTHS = new Map<string, readonly [number, number, ...number[]]>([
  ["banner/cce951b7046d98d7e5061ef7750f5fffb6fc1a0221c447ac73c7d2b64a884b1a", [640, 1200, 1920]],
  ["banner/dd53ebfc6f182615e126840b61671f81183ccfbbe1397237cd5cd4bd832ae3d5", [640, 1200, 1920]],
  ["card/5a591859ad87c4d27f0e9a8d91aef628e7657a8002ac7e1730020510d5f514bf", [320, 508]],
  ["card/29718bbc49328797993f91ddd40998c7044515f4dd4dfc32378ea709a2e6e2fe", [320, 508, 768]],
]);

export function homeArtworkSource(origin: string | undefined, path: unknown, slug: string, slot: ArtworkSlot) {
  if (!origin || !isArtworkPath(path, slug, slot)) return undefined;
  const version = path.slice(path.lastIndexOf("/") + 1);
  const widths = WIDTHS.get(`${slot}/${version}`);
  if (!widths) return undefined;
  const url = (width: number) => `${origin}${path}?variant=home-${width}`;
  return {
    src: url(widths[1]),
    srcSet: widths.map((width) => `${url(width)} ${width}w`).join(", "),
  };
}

const HOME_ARTWORK = new Map<string, {
  shadeColor: string;
  bannerImageClassName: string;
  bannerLeftShade?: string;
}>([
  ["12-minute-confession", { shadeColor: "#251710", bannerImageClassName: "object-[70%_center] md:object-top" }],
  ["past-life-vending", { shadeColor: "#062932", bannerImageClassName: "object-[70%_center] md:object-center" }],
  ["satoori-exam", { shadeColor: "#301b10", bannerImageClassName: "object-[78%_center] md:object-center" }],
  ["checkpoint-17", { shadeColor: "#101c28", bannerImageClassName: "object-[56%_center] md:object-center" }],
  ["midnight-store", {
    shadeColor: "#0b1b1e",
    bannerImageClassName: "object-[82%_center] md:object-[center_30%]",
    bannerLeftShade: "rgb(30 46 50 / 55%)",
  }],
]);

// 이 포스터에 맞는 가로 원본을 사용하되, 새로 올린 배너를 우선한다.
const PREVIOUS_PROTOCOL_ZERO_BANNER =
  "/api/psychology-tests/protocol-zero/artwork/banner/8c11ad9088a3beb11989ee8428883730e98766a493759db0ff0424c4087db358";
const PROTOCOL_ZERO_POSTER =
  "/api/psychology-tests/protocol-zero/artwork/card/97febe70711480adf0739b784d4bc02df3e36ec45277f748704a4beb40fde970";

export function bannerGradientEnabled(slug: string, setting?: boolean | null) {
  return setting ?? (slug !== "protocol-zero");
}

export function bannerArtwork(slug: string, bannerImageUrl?: string | null, thumbnailUrl?: string | null) {
  if (slug === "protocol-zero" && (
    bannerImageUrl === PREVIOUS_PROTOCOL_ZERO_BANNER ||
    (!bannerImageUrl && thumbnailUrl === PROTOCOL_ZERO_POSTER)
  )) {
    const banner = (width: number) => `/artwork/protocol-zero/banner-${width}.webp`;
    return {
      imageUrl: banner(1200),
      srcSet: [640, 1200, 1920].map((width) => `${banner(width)} ${width}w`).join(", "),
      imageClassName: "object-[center_35%]",
    };
  }

  const localArtwork = HOME_ARTWORK.get(slug);
  // 저장 직전의 카드 첨부(blob)도 저장 후의 카드 경로와 동일하게 취급한다.
  const useLocal = localArtwork && (!thumbnailUrl || thumbnailUrl.startsWith("blob:") || isArtworkPath(thumbnailUrl));
  const artwork = bannerImageUrl || useLocal ? localArtwork : undefined;
  const imageUrl = bannerImageUrl ?? (useLocal ? `/artwork/${slug}/banner.webp` : thumbnailUrl);
  return {
    imageUrl,
    shadeColor: artwork?.shadeColor,
    imageClassName: artwork?.bannerImageClassName,
    leftShade: artwork?.bannerLeftShade,
  };
}
