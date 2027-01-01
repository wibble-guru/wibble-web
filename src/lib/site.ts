import type { TestSort } from "./api/queries";

export const SITE_NAME = "Wibble";
export const SITE_TITLE = "무료 심리테스트 모음 | 위블(Wibble)";
export const SITE_DESCRIPTION = "위블(Wibble)은 게임으로 성격과 연애 유형, 취향을 알아보는 무료 심리테스트 사이트예요. 회원가입 없이 바로 시작하고 친구와 결과를 비교해 보세요.";
export const YOUTUBE_URL = "https://www.youtube.com/@wibble-guru";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export function absoluteUrl(pathOrUrl: string) {
  if (/^https?:\/\//.test(pathOrUrl)) return pathOrUrl;
  return `${SITE_URL}${pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`}`;
}

export const DEFAULT_TEST_SORT = "new";

/** 정렬 탭과 카테고리 칩이 같은 캐시 키를 쓰도록 기본 정렬은 URL에서 생략한다. */
export function testsPath(sort: TestSort, category?: string) {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (sort !== DEFAULT_TEST_SORT) params.set("sort", sort);
  return params.size ? `/tests?${params}` : "/tests";
}

export const testPath = (slug: string) => `/t/${slug}`;
/** 결과 페이지 경로. playId는 한 판마다 새로 만드는 공유용 id (쿼리는 src/lib/shared-result.ts) */
export const resultPath = (slug: string, playId: string) => `/t/${slug}/result/${encodeURIComponent(playId)}`;

export const SITE_TAGLINE = "게임으로 즐기는 심리테스트";
export const CONTACT_EMAIL = "contact@wibble.guru";
export const COPYRIGHT_YEAR = 2026;

/** 푸터 SNS. 계정이 생기면 주소를 넣는다 — 비어 있으면 아이콘만 보이고 눌리지 않는다. */
export const SOCIAL_LINKS: { id: "x" | "kakao" | "instagram"; label: string; href: string | null }[] = [
  { id: "x", label: "X", href: null },
  { id: "kakao", label: "카카오톡 채널", href: null },
  { id: "instagram", label: "인스타그램", href: "https://www.instagram.com/wibble.guru/" },
];
