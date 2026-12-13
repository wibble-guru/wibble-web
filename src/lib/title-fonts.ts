import type { CSSProperties } from "react";

/**
 * 포스터·배너 제목 글꼴 (Figma "Top poster"). 서버는 테스트의 `titleFont`로 아래 키 중 하나를 보낸다 (docs/api.md).
 * - size: 폭 200px 이상 포스터에서의 글자 크기(px). 더 좁은 포스터에서는 폭에 비례해 줄어든다.
 * - 글꼴 파일은 src/app/fonts.ts에서 CSS 변수(--font-t-<키>)로 불러온다.
 */
export const TITLE_FONTS = {
  "gothic-a1": { label: "고딕 A1", group: "고딕 · 코딩", size: 22, weight: 800 },
  "ibm-plex-sans-kr": { label: "IBM Plex Sans KR", group: "고딕 · 코딩", size: 23, weight: 700 },
  "nanum-gothic": { label: "나눔고딕", group: "고딕 · 코딩", size: 22, weight: 800 },
  "nanum-gothic-coding": { label: "나눔고딕코딩", group: "고딕 · 코딩", size: 22, weight: 700 },
  "gowun-dodum": { label: "고운돋움", group: "고딕 · 코딩", size: 26, weight: 400 },
  "orbit": { label: "오르비트", group: "고딕 · 코딩", size: 26, weight: 400 },
  "sunflower": { label: "해바라기", group: "고딕 · 코딩", size: 24, weight: 700 },
  "black-han-sans": { label: "검은고딕 (Black Han Sans)", group: "제목 · 장식", size: 25, weight: 400 },
  "do-hyeon": { label: "도현", group: "제목 · 장식", size: 26, weight: 400 },
  "gasoek-one": { label: "가석원", group: "제목 · 장식", size: 23, weight: 400 },
  "gugi": { label: "구기", group: "제목 · 장식", size: 25, weight: 400 },
  "moirai-one": { label: "모이라이 원", group: "제목 · 장식", size: 24, weight: 400 },
  "black-and-white-picture": { label: "흑백사진", group: "제목 · 장식", size: 30, weight: 400 },
  "kirang-haerang": { label: "기랑해랑", group: "제목 · 장식", size: 28, weight: 400 },
  "stylish": { label: "스타일리쉬", group: "제목 · 장식", size: 28, weight: 400 },
  "gowun-batang": { label: "고운바탕", group: "명조 · 바탕", size: 24, weight: 700 },
  "song-myung": { label: "송명", group: "명조 · 바탕", size: 26, weight: 400 },
  "nanum-myeongjo": { label: "나눔명조", group: "명조 · 바탕", size: 23, weight: 800 },
  "hahmlet": { label: "함렡 (Hahmlet)", group: "명조 · 바탕", size: 23, weight: 700 },
  "diphylleia": { label: "산하엽", group: "명조 · 바탕", size: 24, weight: 400 },
  "yeon-sung": { label: "연성", group: "명조 · 바탕", size: 27, weight: 400 },
  "jua": { label: "주아", group: "둥근 글씨", size: 26, weight: 400 },
  "watermelon-salad": { label: "수박화체", group: "둥근 글씨", size: 26, weight: 400 },
  "bagel-fat-one": { label: "베이글 팻 원", group: "둥근 글씨", size: 23, weight: 400 },
  "dongle": { label: "동글", group: "둥근 글씨", size: 34, weight: 700 },
  "cute-font": { label: "귀여운 폰트", group: "둥근 글씨", size: 32, weight: 400 },
  "gamja-flower": { label: "감자꽃마을", group: "둥근 글씨", size: 29, weight: 400 },
  "single-day": { label: "싱글데이", group: "둥근 글씨", size: 28, weight: 400 },
  "gaegu": { label: "개구쟁이", group: "손글씨 · 붓글씨", size: 28, weight: 700 },
  "nanum-pen-script": { label: "나눔손글씨 펜", group: "손글씨 · 붓글씨", size: 31, weight: 400 },
  "nanum-brush-script": { label: "나눔손글씨 붓", group: "손글씨 · 붓글씨", size: 32, weight: 400 },
  "hi-melody": { label: "하이멜로디", group: "손글씨 · 붓글씨", size: 30, weight: 400 },
  "poor-story": { label: "서툰이야기", group: "손글씨 · 붓글씨", size: 27, weight: 400 },
  "dokdo": { label: "독도", group: "손글씨 · 붓글씨", size: 31, weight: 400 },
  "east-sea-dokdo": { label: "대한민국독도", group: "손글씨 · 붓글씨", size: 32, weight: 400 },
} as const;

export type TitleFontKey = keyof typeof TITLE_FONTS;
export const titleFontKeys = Object.keys(TITLE_FONTS) as [TitleFontKey, ...TitleFontKey[]];

export const titleFontGroups = Array.from(new Set(titleFontKeys.map((key) => TITLE_FONTS[key].group)), (group) => ({
  group, keys: titleFontKeys.filter((key) => TITLE_FONTS[key].group === group),
}));

/** titleFont가 없을 때: 본문 글꼴(SUIT) 굵게 */
export const DEFAULT_TITLE_FONT = { size: 22, weight: 700 } as const;

export function titleFontStyle(key: TitleFontKey | null | undefined) {
  const font = key ? TITLE_FONTS[key] : DEFAULT_TITLE_FONT;
  return {
    fontFamily: key ? `var(--font-t-${key}), var(--font-sans)` : undefined,
    fontWeight: font.weight,
    "--title-size": font.size,
  } as CSSProperties;
}
