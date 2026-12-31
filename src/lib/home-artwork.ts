import { isArtworkPath, type ArtworkSlot } from "@/lib/test-artwork";
import bundledWidths from "./bundled-widths.json";
import { responsiveArtwork } from "./responsive-artwork";

const localWidths: Record<string, number[]> = bundledWidths;

export function homeArtworkSource(
  origin: string | undefined,
  path: string | null | undefined,
  slug: string,
  slot: ArtworkSlot,
  widths?: readonly number[],
) {
  if (!path) return undefined;
  const localPath = `/artwork/${slug}/${slot === "banner" ? "banner" : "poster"}.webp`;
  if (path === localPath) {
    return responsiveArtwork(localWidths[path], (width) => path.replace(".webp", `-${width}.webp`));
  }
  if (!isArtworkPath(path, slug, slot)) return undefined;
  // 내부 API는 사이트 프록시에 같은 변형만 요청한다.
  return responsiveArtwork(widths, (width) => `${origin ?? ""}${path}?variant=home-${width}&revalidate=true`);
}

const HOME_ARTWORK = new Map<string, {
  shadeColor: string;
  bannerImageClassName: string;
  bannerLeftShade?: string;
}>([
  ["12-minute-confession", { shadeColor: "#251710", bannerImageClassName: "object-[70%_center] md:object-top" }],
  ["past-life-vending", { shadeColor: "#062932", bannerImageClassName: "object-[70%_center] md:object-center" }],
  ["satoori-exam", { shadeColor: "#301b10", bannerImageClassName: "object-[78%_center] md:object-center" }],
  ["jeju-exam", { shadeColor: "#073b46", bannerImageClassName: "object-[69%_center] md:object-center" }],
  ["checkpoint-17", { shadeColor: "#101c28", bannerImageClassName: "object-[56%_center] md:object-center" }],
  ["new-year-2027", { shadeColor: "#07152e", bannerImageClassName: "object-[64%_center] md:object-center" }],
  ["common-sense-quiz", { shadeColor: "#003828", bannerImageClassName: "object-[72%_40%] md:object-[63%_40%]" }],
  ["iq-test", { shadeColor: "#062187", bannerImageClassName: "object-[64%_55%]" }],
  ["first-bite-exam", { shadeColor: "#202643", bannerImageClassName: "object-[77%_center] md:object-center" }],
  ["fortune-cookie", { shadeColor: "#733719", bannerImageClassName: "object-[82%_center] md:object-center" }],
  ["life-shop", { shadeColor: "#521633", bannerImageClassName: "object-[75%_center] md:object-center" }],
  ["love-gem", { shadeColor: "#151532", bannerImageClassName: "object-[75%_center] md:object-center" }],
  ["year-guess", { shadeColor: "#39152d", bannerImageClassName: "object-[75%_center] md:object-center" }],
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
  // 번들 배너의 파란 제목 영역만 어둡게 한다. 새로 올린 이미지에는 기존 설정을 유지한다.
  const firstBiteBanner = imageUrl === "/artwork/first-bite-exam/banner.webp";
  // 좁은 화면에서는 캐릭터가 시작 버튼과 겹치지 않게 원본 하단의 칠판색으로 여백을 둔다.
  const quizBanner = imageUrl === "/artwork/common-sense-quiz/banner.webp";
  return {
    imageUrl,
    shadeColor: artwork?.shadeColor,
    imageClassName: firstBiteBanner ? "object-[43%_center] md:object-center"
      : quizBanner ? "max-[360px]:object-[69%_40%] max-[360px]:pb-10 max-md:bg-[#013722] max-md:pb-8 object-[72%_40%] md:object-[63%_40%]"
      : artwork?.bannerImageClassName,
    gradientClassName: firstBiteBanner ? "[mask-image:linear-gradient(90deg,#0008_20%,transparent_50%)]" : undefined,
    leftShade: artwork?.bannerLeftShade,
  };
}
