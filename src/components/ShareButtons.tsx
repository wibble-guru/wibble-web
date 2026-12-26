"use client";

import { optedOut, reportShare, sharedUrl } from "@/lib/analytics";
import Script from "next/script";
import { useRef, useState } from "react";
import { getKakao, takeKakaoCode, prepareKakaoCode, KAKAO_SDK_INTEGRITY, KAKAO_SDK_SRC } from "@/lib/kakao";
import { cx } from "@/lib/format";
import { InstagramIcon, KakaoIcon, LinkIcon } from "./icons";

type Props = {
  slug: string;
  /** 공유될 페이지의 절대 URL */
  url: string;
  title: string;
  description: string;
  /** 공유용 이미지 절대 URL과 알려진 원본 크기 */
  image: { url: string; width?: number; height?: number };
  /** 게임이 직접 그린 성적표는 스토리 파일로만 사용한다. */
  storyImage?: Blob;
  ctaLabel?: string;
  align?: "center" | "start";
};

/** 카카오톡 · 인스타 스토리 · 링크 복사 */
export function ShareButtons({ slug, url, title, description, image, storyImage, ctaLabel = "나도 테스트하기", align = "center" }: Props) {
  const [notice, setNotice] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);

  function flash(message: string) {
    setNotice(message);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNotice(null), 2500);
  }

  async function copyLink(code: string) {
    try {
      await navigator.clipboard.writeText(sharedUrl(url, code));
      return true;
    } catch {
      return false;
    }
  }

  function shareKakao() {
    const kakao = getKakao();
    if (!kakao) {
      flash(process.env.NEXT_PUBLIC_KAKAO_JS_KEY ? "카카오 공유를 준비하는 중이에요. 잠시 후 다시 눌러주세요." : "카카오 공유가 아직 설정되지 않았어요.");
      return;
    }
    const issued = optedOut() ? null : takeKakaoCode(slug);
    const code = issued ?? crypto.randomUUID();
    const target = sharedUrl(url, code, !!issued);
    const link = { mobileWebUrl: target, webUrl: target };
    const dimensions = image.width && image.height ? { imageWidth: image.width, imageHeight: image.height } : {};
    kakao.Share.sendDefault({
      objectType: "feed",
      ...(issued ? { serverCallbackArgs: { shareCode: issued } } : {}),
      content: { title, description, imageUrl: image.url, ...dimensions, link },
      buttons: [{ title: ctaLabel, link }],
    });
    reportShare(slug, "KAKAO", code);
  }

  /** 웹에서 스토리에 바로 올리는 공식 API는 없어서, 링크를 복사하고 이미지를 OS 공유 시트로 넘긴다. */
  async function shareInstagramStory() {
    const code = crypto.randomUUID();
    const copied = await copyLink(code);
    try {
      let blob = storyImage;
      if (!blob) {
        const response = await fetch(image.url);
        if (!response.ok) throw new Error(String(response.status));
        blob = await response.blob();
      }
      const type = blob.type || "image/png";
      const extension = type === "image/webp" ? "webp" : type === "image/jpeg" ? "jpg" : "png";
      const file = new File([blob], `wibble.${extension}`, { type });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
        reportShare(slug, "SHARE", code);
        if (copied) flash("링크를 복사했어요. 스토리의 링크 스티커에 붙여넣어 주세요!");
        return;
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        if (copied) reportShare(slug, "COPY", code);
        return;
      }
    }
    if (copied) reportShare(slug, "COPY", code);
    flash(copied ? "링크를 복사했어요. 화면을 캡처해 스토리에 올리고 링크 스티커로 붙여넣어 주세요!" : "이 브라우저에서는 공유를 지원하지 않아요.");
  }

  async function onCopy() {
    const code = crypto.randomUUID();
    const copied = await copyLink(code);
    if (copied) reportShare(slug, "COPY", code);
    flash(copied ? "링크를 복사했어요!" : "복사하지 못했어요.");
  }

  const button = "flex flex-col items-center gap-2 text-label-s text-ink-2";
  const square = "grid size-[60px] place-items-center rounded-xl transition-transform active:scale-95";

  return (
    <div className={cx("flex flex-col gap-2", align === "center" ? "items-center" : "items-start")}>
      <Script src={KAKAO_SDK_SRC} integrity={KAKAO_SDK_INTEGRITY} crossOrigin="anonymous" strategy="lazyOnload" onReady={() => { if (!optedOut()) void prepareKakaoCode(slug); }} />
      <div className="flex gap-7">
        <button type="button" onClick={shareKakao} className={button}>
          <span className={cx(square, "bg-kakao")}><KakaoIcon /></span>카카오톡
        </button>
        <button type="button" onClick={shareInstagramStory} className={button}>
          <span className={cx(square, "bg-[linear-gradient(45deg,#f9ce34_0%,#ee2a7b_55%,#6228d7_100%)] text-white")}><InstagramIcon size={26} /></span>
          인스타 스토리
        </button>
        <button type="button" onClick={onCopy} className={button}>
          <span className={cx(square, "bg-brand-50 text-primary")}><LinkIcon size={26} /></span>링크 복사
        </button>
      </div>
      <p aria-live="polite" className="min-h-5 text-center text-label text-ink-3">{notice}</p>
    </div>
  );
}
