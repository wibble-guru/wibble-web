import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { PREVIEW_COOKIE, validPreviewSession } from "@/lib/preview";
import { DEFAULT_TEST_SORT } from "@/lib/site";
import type { DurationSort } from "@/lib/test-duration";
import { isValidId } from "@/lib/ids";
import { ApiContractError, apiGet, apiGetOrNull, ApiRequestError, getPublicApiOrigin } from "./client";
import { collectCatalog } from "./catalog-pages";
import type { TestSummary } from "./schemas";
import { ApiCategorySchema, ApiTestPageSchema, ApiTestSchema, toCategory, toTestDetail, toTestSummary } from "./wibble";

/*
 * 페이지가 쓰는 데이터 함수. 전부 "use cache"로 캐시되고, 태그로 무효화할 수 있다.
 * Wibble API(/api/psychology-…) 응답을 wibble.ts에서 화면용 형식으로 바꿔 돌려준다.
 * 서버에서 데이터가 바뀌면 POST /api/revalidate 로 아래 태그를 알려주면 된다 (docs/api.md).
 *
 * 캐시를 읽기 전 요청별 입장 권한을 확인한다. 쿠키는 공유 캐시에 넣지 않는다.
 */
async function requirePreview() {
  // 입장 만료 시각은 사전 렌더링 이후 실제 요청 시점에 검사한다.
  await connection();
  await checkPreviewCookie();
}

async function checkPreviewCookie() {
  if (!validPreviewSession((await cookies()).get(PREVIEW_COOKIE)?.value)) redirect("/access");
}

// 홈과 전체 테스트는 클릭 전에도 입장 쿠키와 만료 시각을 확인한다.
// connection()은 사전 요청을 클릭 시점까지 미루므로 요청별 비공개 범위에서 검사한다.
async function requireBrowsePreview() {
  "use cache: private";
  cacheLife({ stale: 300 });
  await checkPreviewCookie();
}

export const cacheTags = {
  categories: "categories",
  tests: "tests",
  test: (slug: string) => `test:${slug}`,
  result: (slug: string, resultId: string) => `result:${slug}:${resultId}`,
} as const;

/** new: 최신순 · popular: 이번 주 인기 · all-time: 누적 참여 수 */
export type TestSort = "new" | "popular" | "all-time" | DurationSort;
export type TestListQuery = {
  category?: string;
  sort?: TestSort;
};
type HomeRankingQuery = { sort: "popular" | "all-time"; limit: number };

const TESTS = "/api/psychology-tests";
/** 목록 API의 최대 페이지 크기. 검색·추천·배너는 첫 페이지만 사용한다. */
const SCAN_SIZE = 100;

export async function getCategories() {
  await requireBrowsePreview();
  return cachedGetCategories();
}

async function cachedGetCategories() {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.categories);
  const items = await apiGet("/api/psychology-categories", ApiCategorySchema.array());
  return items.map(toCategory);
}

export async function getTests(query: TestListQuery = {}) {
  await requireBrowsePreview();
  return cachedGetTests(query);
}

export async function getHomeRanking(query: HomeRankingQuery) {
  await requireBrowsePreview();
  return cachedHomeRanking(query);
}

export async function getInitialFeaturedTests(): Promise<TestSummary[] | null> {
  await requireBrowsePreview();
  return getPublicApiOrigin() ? cachedFeaturedTests("initial") : null;
}

export async function retryFeaturedTests(): Promise<TestSummary[] | null> {
  await requireBrowsePreview();
  return cachedFeaturedTests("request");
}

async function cachedFeaturedTests(phase: "initial" | "request") {
  "use cache";
  cacheTag(cacheTags.tests);
  try {
    const tests = await fetchFeaturedTests();
    cacheLife("hours");
    return tests;
  } catch (error) {
    if (!(error instanceof ApiRequestError || error instanceof ApiContractError)) throw error;
    // Cache Components requires a five-minute expiry to keep the retry shell prerenderable.
    // Request-time retries use a separate entry so they can recover before the shell refreshes.
    if (phase === "initial") cacheLife({ stale: 30, revalidate: 30, expire: 300 });
    else cacheLife("seconds");
    return null;
  }
}

async function fetchFeaturedTests() {
  const { items } = await apiGet(TESTS, ApiTestPageSchema, { sort: "latest", size: SCAN_SIZE, page: 0 });
  // Use the latest tests when the catalog has no featured selection.
  const featured = items.filter((test) => test.featured);
  return (featured.length ? featured : items).slice(0, 5).map(toTestSummary);
}

/** new → 최신순, popular → 이번 주 인기, all-time → 누적 인기 */
const SORT_PARAMS: Record<TestSort, { sort: string; period?: string }> = {
  new: { sort: "latest" },
  shortest: { sort: "shortest" },
  longest: { sort: "longest" },
  popular: { sort: "popular", period: "weekly" },
  "all-time": { sort: "popular", period: "all_time" },
};

async function cachedGetTests(query: TestListQuery = {}) {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.tests);
  const sort = SORT_PARAMS[query.sort ?? DEFAULT_TEST_SORT];
  const items = await collectCatalog((page) =>
    apiGet(TESTS, ApiTestPageSchema, { ...sort, category: query.category, size: SCAN_SIZE, page }),
  );
  return items.map(toTestSummary);
}

async function cachedHomeRanking(query: HomeRankingQuery) {
  "use cache";
  cacheTag(cacheTags.tests);
  try {
    const tests = await fetchTests({ ...SORT_PARAMS[query.sort], size: query.limit });
    cacheLife("hours");
    return tests;
  } catch (error) {
    if (!(error instanceof ApiRequestError || error instanceof ApiContractError)) throw error;
    cacheLife("seconds");
    return null;
  }
}

async function fetchTests(params: { sort: string; period?: string; category?: string; size: number }) {
  const { items } = await apiGet(TESTS, ApiTestPageSchema, { ...params, page: 0 });
  return items.map(toTestSummary);
}

export async function searchTests(q: string, limit = 30) {
  await requirePreview();
  return cachedSearchTests(q, limit);
}

async function cachedSearchTests(q: string, limit = 30) {
  "use cache";
  cacheLife("minutes");
  cacheTag(cacheTags.tests);
  const keyword = q.trim().toLowerCase();
  if (!keyword) return [];
  // 서버에 검색 API가 없어 최신 목록에서 제목·설명·장르로 거른다
  const tests = await fetchTests({ sort: "latest", size: SCAN_SIZE });
  const matches = (t: TestSummary) => [t.title, t.description, ...t.genres].some((text) => text.toLowerCase().includes(keyword));
  return tests.filter(matches).slice(0, limit);
}

export async function getTest(slug: string) {
  await requirePreview();
  return cachedGetTest(slug);
}

async function cachedGetTest(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.test(slug));
  if (!isValidId(slug)) return null;
  const test = await apiGetOrNull(`${TESTS}/${slug}`, ApiTestSchema);
  return test && toTestDetail(test);
}

export async function getRecommendations(slug: string, limit = 4) {
  await requirePreview();
  return cachedGetRecommendations(slug, limit);
}

async function cachedGetRecommendations(slug: string, limit = 4) {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.test(slug), cacheTags.tests);
  if (!isValidId(slug)) return [];
  // 서버에 추천 API가 없어 최신 목록에서 같은 카테고리를 먼저 고른다
  const tests = await fetchTests({ sort: "latest", size: SCAN_SIZE });
  const current = tests.find((t) => t.slug === slug);
  const others = tests.filter((t) => t.slug !== slug);
  const related = (t: TestSummary) => (current?.categories.some((c) => t.categories.includes(c)) ? 0 : 1);
  return others.sort((a, b) => related(a) - related(b)).slice(0, limit);
}
