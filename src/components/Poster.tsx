import Image, { getImageProps } from "next/image";
import type { CSSProperties } from "react";
import { preload } from "react-dom";
import type { TestSummary, ThumbnailColor } from "@/lib/api/schemas";
import { cx } from "@/lib/format";
import { bannerGradientEnabled, homeArtworkSource } from "@/lib/home-artwork";
import { isArtworkPath, isBundledArtworkPath } from "@/lib/test-artwork";
import { titleFontStyle } from "@/lib/title-fonts";
import { TestBadges, THUMB_BG, isHorror } from "./TestBits";
import { TestLink } from "./TestLink";

/** 썸네일 색마다 같은 계열의 진한 그림자 색 (흰 글씨 5:1 이상) */
const SHADE: Record<ThumbnailColor, string> = {
  sky: "#2a6fbd",
  pink: "#b8396d",
  lemon: "#8a6100",
  mint: "#1b7a57",
  lilac: "#6b4fd1",
  peach: "#b04f23",
};

export function shadeFor(test: TestSummary) {
  if (test.shadeColor) return test.shadeColor;
  if (isHorror(test)) return "#0b0d17";
  if (test.thumbnailUrl) return "#1a2030";
  return SHADE[test.thumbnailColor ?? "sky"];
}

export const genreLine = (test: TestSummary) => [...test.genres, test.durationLabel].filter(Boolean).join(" · ");

const shadeStyle = (test: TestSummary) => ({ "--shade": shadeFor(test) }) as CSSProperties;

/**
 * 포스터 카드 (Figma 99 컴포넌트 / Top poster).
 * 이미지 썸네일이 있으면 이미지, 없으면 파스텔 바탕 + 이모지. 아래쪽은 같은 계열 진한 색으로 어두워지고
 * 그 위에 테스트별 제목 글꼴 + 장르 줄을 얹는다. 높이는 className으로 정한다.
 */
export function TestPoster({ test, sizes, className, artworkOrigin, eager, preview }: {
  test: TestSummary;
  sizes: string;
  className?: string;
  artworkOrigin?: string;
  eager?: boolean;
  preview?: boolean;
}) {
  const horror = isHorror(test);
  const genre = genreLine(test);
  const thumbnail = test.thumbnailUrl;
  const showGradient = test.cardGradient ?? true;
  const uploaded = isArtworkPath(thumbnail);
  const src = artworkOrigin && uploaded ? `${artworkOrigin}${thumbnail}` : thumbnail;
  const responsive = homeArtworkSource(artworkOrigin, thumbnail, test.slug, "card");
  const imageClassName = "object-cover transition-transform duration-300 group-hover:scale-[1.03]";
  const loading = eager ? "eager" : "lazy";
  const image = responsive && getImageProps({
    src: responsive.src, alt: "", fill: true, unoptimized: true, sizes, loading, className: imageClassName,
  }).props;
  return (
    <TestLink slug={test.slug} style={shadeStyle(test)}
      className={cx(
        "@container group relative block overflow-hidden rounded-xl outline-offset-4 transition-transform active:scale-[0.98]",
        test.thumbnailUrl ? "bg-night-900" : horror ? "bg-night-900" : THUMB_BG[test.thumbnailColor ?? "sky"],
        className,
      )}>
      {responsive && image ? (
        <picture><img {...image} alt="" srcSet={responsive.srcSet} sizes={sizes} /></picture>
      ) : src ? (
        <Image src={src} alt="" fill sizes={sizes} loading={loading} unoptimized={preview || uploaded || isBundledArtworkPath(thumbnail)}
          className={imageClassName} />
      ) : (
        <>
          {horror && <span aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_50%_50%_at_50%_75%,rgb(255_196_107/0.38),transparent_55%)]" />}
          <span aria-hidden className={cx("poster-gloss", horror && "bg-white/12")} />
          <span aria-hidden className="absolute inset-x-0 top-[22.42%] text-center text-[76px] leading-[90px]">
            {test.emoji ?? (horror ? "🕯️" : "✨")}
          </span>
        </>
      )}
      {showGradient && <span aria-hidden
        className={cx("absolute inset-x-0 bottom-0 top-[42.42%]",
          test.thumbnailUrl
            ? "bg-[linear-gradient(to_bottom,transparent,color-mix(in_srgb,var(--shade)_85%,transparent)_50%,var(--shade))]"
            : "bg-[linear-gradient(to_bottom,transparent,color-mix(in_srgb,var(--shade)_88%,transparent)_55%,var(--shade))]")} />}
      <span className={cx("absolute inset-x-3 bottom-4 flex flex-col items-center gap-1 text-center text-white",
        !showGradient && "[text-shadow:0_1px_3px_rgb(0_0_0/70%)]")}>
        <span className="poster-title line-clamp-2 whitespace-pre-line" style={titleFontStyle(test.titleFont)}>
          {test.posterTitle ?? test.title}
        </span>
        {genre && <span className="text-label-s text-white/80">{genre}</span>}
      </span>
      <TestBadges test={test} />
    </TestLink>
  );
}

export function BannerGradient({ leftShade }: { leftShade?: string }) {
  return (
    <span aria-hidden style={{ "--hero-left-shade": leftShade } as CSSProperties} className={cx(
      "absolute inset-0",
      "bg-[linear-gradient(90deg,color-mix(in_srgb,var(--hero-left-shade,var(--shade))_92%,transparent),color-mix(in_srgb,var(--hero-left-shade,var(--shade))_65%,transparent)_50%,color-mix(in_srgb,var(--shade)_10%,transparent)_85%),linear-gradient(color-mix(in_srgb,var(--shade)_25%,transparent),color-mix(in_srgb,var(--shade)_25%,transparent))]",
      "md:bg-[linear-gradient(180deg,transparent_55%,color-mix(in_srgb,var(--shade)_50%,transparent)),linear-gradient(90deg,color-mix(in_srgb,var(--hero-left-shade,var(--shade))_92%,transparent),color-mix(in_srgb,var(--hero-left-shade,var(--shade))_70%,transparent)_40%,transparent_70%),linear-gradient(color-mix(in_srgb,var(--shade)_25%,transparent),color-mix(in_srgb,var(--shade)_25%,transparent))]",
    )} />
  );
}

/**
 * 홈 배너 한 장 (Figma 01 홈 / 오늘의 테스트). 배너 전체가 링크이고 "시작하기"는 모양만 버튼.
 * 그라데이션을 끄면 배경 이미지는 원본 색을 유지한다.
 */
export function HeroSlide({ test, priority, unoptimized, srcSet, imageClassName, leftShade }: {
  test: TestSummary;
  priority?: boolean;
  unoptimized: boolean;
  srcSet?: string;
  imageClassName?: string;
  leftShade?: string;
}) {
  const genre = genreLine(test);
  const sizes = "(min-width: 1248px) 1200px, (min-width: 1200px) 1152px, (min-width: 768px) calc(100vw - 48px), calc(100vw - 32px)";
  const image = test.thumbnailUrl ? getImageProps({
    src: test.thumbnailUrl,
    alt: "",
    fill: true,
    unoptimized,
    sizes,
    loading: priority ? "eager" : "lazy",
    fetchPriority: priority ? "high" : "low",
    className: cx("object-cover", imageClassName),
  }).props : null;
  const showGradient = bannerGradientEnabled(test.slug, test.bannerGradient);
  if (priority && image) {
    // 배너가 교체되면 preload도 함께 갱신되도록, 원본 한 장도 HTML의 imagesrcset으로 보낸다.
    preload(image.src, { as: "image", imageSrcSet: srcSet ?? image.srcSet ?? image.src, imageSizes: srcSet ? sizes : image.sizes, fetchPriority: "high" });
  }
  return (
    <TestLink slug={test.slug} prefetchOn="visible" style={shadeStyle(test)}
      className={cx("relative block size-full overflow-hidden outline-offset-[-4px]",
        test.thumbnailUrl || isHorror(test) ? "bg-night-900" : THUMB_BG[test.thumbnailColor ?? "sky"])}>
      {image ? (
        <picture><img {...image} alt="" srcSet={srcSet ?? image.srcSet} sizes={srcSet ? sizes : image.sizes} /></picture>
      ) : (
        <span aria-hidden className="absolute right-[12%] top-1/2 -translate-y-1/2 text-[88px] leading-none md:right-[16%] md:text-[160px]">
          {test.emoji ?? "✨"}
        </span>
      )}
      {showGradient && <BannerGradient leftShade={leftShade} />}
      <span className={cx("absolute inset-y-0 left-5 flex max-w-[60%] flex-col justify-center gap-1 text-white md:left-16 md:max-w-[640px] md:gap-2",
        !showGradient && "[text-shadow:0_1px_3px_rgb(0_0_0/55%)]")}>
        <span className="hero-title line-clamp-2 whitespace-pre-line" style={titleFontStyle(test.titleFont)}>
          {test.posterTitle ?? test.title}
        </span>
        {genre && <span className="text-caption text-white/80 md:text-body">{genre}</span>}
      </span>
      <span className="absolute bottom-4 right-4 inline-flex h-10 items-center rounded-lg bg-white px-5 text-subtitle-s text-brand-600 md:bottom-8 md:right-8 md:h-auto md:px-8 md:py-3 md:text-subtitle">
        시작하기
      </span>
    </TestLink>
  );
}
