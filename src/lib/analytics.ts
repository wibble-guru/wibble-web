import { clearRecommendations, remember } from "./recommendations.ts";
import type { Detail, EventKind } from "./game-events";

type Identity = { visitorId: string; sessionId: string; created: number; last: number };
type Context = { entryId: string; playId?: string; resultPath?: string };
const uuid = /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i;
const storageKey = "wibble:audience:v1";
const optOutKey = "wibble:no-analytics";
const active = new Map<string, Context>();
let memory: Identity | undefined;
let disabled = false;
let firstVisitInDocument = true;

// 하위 도메인까지 일치시키되 네이버의 세부 서비스는 포털보다 먼저 구분한다.
const domains = {
  INSTAGRAM: ["instagram.com"], THREADS: ["threads.net", "threads.com"],
  FACEBOOK: ["facebook.com", "fb.com", "fb.me"], X: ["t.co", "twitter.com", "x.com"],
  YOUTUBE: ["youtube.com", "youtu.be"], TIKTOK: ["tiktok.com"], KAKAO: ["kakao.com", "kko.to", "kakao.link"],
  NAVER_SEARCH: ["search.naver.com"], NAVER_BLOG: ["blog.naver.com"], NAVER_CAFE: ["cafe.naver.com"],
  NAVER: ["naver.com", "naver.me"], GOOGLE: ["google.com", "google.co.kr", "google.co.jp", "google.co.uk"],
  DAUM: ["daum.net"], BING: ["bing.com"], FMKOREA: ["fmkorea.com"], DCINSIDE: ["dcinside.com"],
  THEQOO: ["theqoo.net"], EVERYTIME: ["everytime.kr"], REDDIT: ["reddit.com", "redd.it"],
};
const knownSources = Object.keys(domains) as (keyof typeof domains)[];
export const referrerSources = [...knownSources, "OTHER", "UNKNOWN"] as const;
export type ReferrerSource = typeof referrerSources[number];

export function classifyReferrer(referrer: string, siteHost: string): ReferrerSource {
  if (!referrer) return "UNKNOWN";
  try {
    const url = new URL(referrer);
    if (url.protocol !== "https:" && url.protocol !== "http:") return "UNKNOWN";
    const host = url.hostname.replace(/\.$/, "");
    const matches = (domain: string) => host === domain || host.endsWith("." + domain);
    if (host === siteHost || matches("wibble.guru")) return "UNKNOWN";
    return knownSources.find(key => domains[key].some(matches)) ?? "OTHER";
  } catch {
    return "UNKNOWN";
  }
}

export function browserOptOut() {
  return typeof window !== "undefined" && (navigator.doNotTrack === "1"
    || ("globalPrivacyControl" in navigator && navigator.globalPrivacyControl === true));
}

export function optedOut() {
  if (typeof window === "undefined" || browserOptOut()) return true;
  try { return localStorage.getItem(optOutKey) === "1"; } catch { return disabled; }
}

export function setOptOut(value: boolean) {
  if (value) { discardSteps(); clearRecommendations(); }
  pendingCard = undefined;
  disabled = value;
  memory = undefined;
  active.clear();
  try {
    localStorage.removeItem(storageKey);
    if (value) localStorage.setItem(optOutKey, "1");
    else localStorage.removeItem(optOutKey);
  } catch { /* 저장 공간이 없는 경우 현재 탭에서만 적용한다. */ }
}

export function nextIdentity(previous: Identity | undefined, now: number): Identity {
  const valid = (id: unknown) => typeof id === "string" && uuid.test(id);
  if (!previous || !valid(previous.visitorId) || !valid(previous.sessionId)
    || !Number.isFinite(previous.created) || !Number.isFinite(previous.last)
    || now < previous.last || previous.last < previous.created || now - previous.created >= 90 * 86_400_000) {
    return { visitorId: crypto.randomUUID(), sessionId: crypto.randomUUID(), created: now, last: now };
  }
  const sessionId = now - previous.last >= 30 * 60_000 ? crypto.randomUUID() : previous.sessionId;
  return { visitorId: previous.visitorId, sessionId, created: previous.created, last: now };
}

function identity() {
  let previous = memory;
  try {
    previous = JSON.parse(localStorage.getItem(storageKey) || "null") ?? undefined;
  } catch { /* 브라우저 저장소를 사용할 수 없어도 게임은 그대로 실행한다. */ }
  memory = nextIdentity(previous, Date.now());
  try { localStorage.setItem(storageKey, JSON.stringify(memory)); } catch { /* 현재 탭에서만 사용 */ }
  return { ...memory, newSession: previous?.sessionId !== memory.sessionId };
}

// 같은 식별자로 한 번만 재시도한다. 수집 오류가 시작·공유·결과 이동을 막지 않는다.
async function post(url: string, data: object) {
  const body = JSON.stringify(data);
  for (let attempt = 0; attempt < 2 && !optedOut(); attempt++) {
    try {
      const response = await fetch(url, {
        method: "POST", headers: { "Content-Type": "application/json" }, body,
        keepalive: true, signal: AbortSignal.timeout?.(10_000),
      });
      if (response.status < 500) return;
    } catch { /* 네트워크 단절 */ }
  }
}

function uuidParam(key: string) {
  const value = new URLSearchParams(window.location.search).get(key);
  return value && uuid.test(value) ? value : undefined;
}

type Card = {
  cardId: string; source: string; target: string; slot: number; placement: "DETAIL" | "RESULT";
};
let pendingCard: { card: Card; time: number } | undefined;

export function trackCard(card: Card, clicked: boolean, sameTab = true) {
  if (optedOut()) return;
  if (clicked && sameTab) pendingCard = { card, time: Date.now() };
  void post("/api/analytics/recommendations", { ...card, clicked, visitorId: identity().visitorId });
}

export function recordVisit(page: "SITE" | "DETAIL" | "RESULT", entryId: string, slug?: string) {
  if (optedOut()) return;
  const { visitorId, sessionId, newSession } = identity();
  if (page === "DETAIL" && slug) remember(slug, "DETAIL");
  const pending = pendingCard;
  pendingCard = undefined;
  if (pending && page === "DETAIL" && pending.card.target === slug && Date.now() - pending.time < 60_000) {
    void post("/api/analytics/recommendations", { ...pending.card, clicked: true, visitorId, entryId });
  }
  // 같은 문서에서 페이지를 이동하거나 오래 쉬었다가 돌아오면 이전 외부 출처를 다시 쓰지 않는다.
  let referrerSource: ReferrerSource | undefined;
  if (newSession) {
    const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    referrerSource = firstVisitInDocument && (!navigation || navigation.type === "navigate")
      ? classifyReferrer(window.document?.referrer, window.location.hostname)
      : "UNKNOWN";
  }
  firstVisitInDocument = false;
  if (slug && (page === "DETAIL" || active.get(slug)?.resultPath !== location.pathname)) active.set(slug, { entryId });
  const refCode = slug ? uuidParam("via") ?? uuidParam("shareCode") : undefined;
  const device = window.matchMedia("(pointer: coarse)").matches || innerWidth < 768 ? "MOBILE" : "DESKTOP";
  const code = newSession && !refCode ? new URLSearchParams(window.location.search).get("ig") : null;
  const campaign = code && /^[a-z0-9-]{3,48}$/.test(code) ? code : undefined;
  void post("/api/analytics/visits", { ...(campaign ? { campaign } : {}), page, entryId, slug, visitorId, sessionId, refCode, device, referrerSource });
}

export function rememberResult(slug: string, path: string) {
  const context = active.get(slug);
  if (context) context.resultPath = path.split("?")[0];
}

// 한 프레임의 같은 판만 묶는다. 브라우저 종료 시에도 기존 keepalive 전송과 재시도를 사용한다.
type StepBuffer = {
  slug: string; play: string; entry: string; items: object[]; timer: ReturnType<typeof setTimeout>;
};
let pending: StepBuffer | undefined;

function discardSteps() {
  if (!pending) return;
  clearTimeout(pending.timer);
  pending = undefined;
}

export function flushSteps() {
  const batch = pending;
  discardSteps();
  if (batch && !optedOut()) void post("/api/tests/" + encodeURIComponent(batch.slug) + "/steps", batch.items);
}

export function reportEvent(slug: string, kind: EventKind, eventId: string, detail: Detail, entryId?: string) {
  if (optedOut()) return;
  if (kind === "START" || kind === "COMPLETE" || kind === "SHARE") remember(slug, kind);
  if (entryId && (kind === "START" || kind === "READY")) active.set(slug, { entryId });
  if (entryId && kind === "COMPLETE") active.set(slug, { entryId, playId: eventId });
  if (kind !== "READY") identity();
  const event = { kind, eventId, entryId, ...detail };
  if (pending && (pending.slug !== slug || pending.play !== eventId || pending.entry !== entryId)) flushSteps();
  if (kind === "START" || kind === "COMPLETE" || kind === "SHARE") remember(slug, kind);
  if (entryId && (kind === "STEP" || kind === "ANSWER")) {
    pending ??= { slug, play: eventId, entry: entryId, items: [], timer: setTimeout(flushSteps, 2000) };
    pending.items.push(event);
    if (pending.items.length >= 20) flushSteps();
    return;
  }
  flushSteps();
  void post("/api/tests/" + encodeURIComponent(slug) + "/events", event);
}

export function reportShare(slug: string, kind: "SHARE" | "COPY" | "KAKAO", refCode?: string) {
  const context = active.get(slug);
  const id = kind === "KAKAO" && refCode ? refCode : crypto.randomUUID();
  reportEvent(slug, kind, id, { refCode, playId: context?.playId, channel: kind === "SHARE" ? "INSTAGRAM" : undefined }, context?.entryId);
}

export function sharedUrl(url: string, code?: string, kakao = false) {
  if (!code || optedOut()) return url;
  const target = new URL(url);
  target.searchParams.set(kakao ? "shareCode" : "via", code);
  return target.href;
}

export function kakaoReferral() {
  return optedOut() ? undefined : uuidParam("shareCode");
}
