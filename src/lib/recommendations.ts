import type { TestSummary } from "./api/schemas";

const day = 86_400_000;
const key = "wibble:recommendations:v1";
type Action = "DETAIL" | "SHARE" | "START" | "COMPLETE" | "SEEN";
type Activity = { slug: string; action: Action; time: number };
type Snapshot = { page: string; items: string[]; time: number };
let memory: Activity[] = [];
let snapshots: Snapshot[] = [];

export function clearRecommendations() {
  memory = [];
  snapshots = [];
  try { localStorage.removeItem(key); } catch {}
  try { sessionStorage.removeItem(key); } catch {}
}

function history(now: number) {
  try {
    const stored = JSON.parse(localStorage.getItem(key) ?? "[]");
    if (Array.isArray(stored)) memory = stored;
  } catch { /* 저장소가 막힌 경우 탭 메모리를 사용한다. */ }
  return memory.filter(a => typeof a?.slug === "string" && Number.isFinite(a.time)
    && a.time <= now && now - a.time < 30 * day)
    .filter((a, i, events) => {
      // 이전 버전은 한 이벤트를 연달아 두 번 저장했다. 노출과 상세 방문은 그대로 유지한다.
      const previous = events[i - 1];
      return !previous || a.action === "SEEN" || a.action === "DETAIL" || previous.slug !== a.slug
        || previous.action !== a.action || Math.abs(a.time - previous.time) > 100;
    });
}

export function remember(slug: string, action: Action, time = Date.now()) {
  memory = [...history(time), { slug, action, time }].slice(-600);
  try { localStorage.setItem(key, JSON.stringify(memory)); } catch {}
}

export type Signals = { categories: string[]; weekly: string[]; next?: string[] };
const empty: Signals = { categories: [], weekly: [] };

export function preferences(events: Activity[], categories: Map<string, string[]>, now: number) {
  const weights = { DETAIL: 1, START: 2, COMPLETE: 5, SHARE: 8, SEEN: 0 };
  const scores = new Map<string, number>();
  const started = new Set<string>();
  for (const { slug, action, time } of events) {
    if (!Object.hasOwn(weights, action) || action === "SEEN") continue;
    const points = action === "START" && started.has(slug) ? 4 : weights[action];
    if (action === "START") started.add(slug);
    const tags = categories.get(slug) ?? [];
    for (const tag of tags) {
      const score = points * Math.pow(0.5, (now - time) / (7 * day)) / tags.length;
      scores.set(tag, (scores.get(tag) ?? 0) + score);
    }
  }
  return scores;
}

export function selectTests(pool: TestSummary[], source: string, limit: number, events: Activity[], now: number, signals = empty) {
  const unique = new Map(pool.map(t => [t.slug, t]));
  unique.delete(source);
  const categories = new Map(pool.map(t => [t.slug, t.categories]));
  categories.set(source, signals.categories);
  const taste = preferences(events, categories, now);
  const peak = Math.max(1, ...taste.values());
  const ranked = Array.from(unique.values(), test => {
    const actions = events.filter(e => e.slug === test.slug);
    const done = actions.findLast(e => e.action === "COMPLETE");
    const seen = actions.findLast(e => e.action === "SEEN");
    const start = actions.findLast(e => e.action === "START");
    const tier = done ? 3 : seen ? 2 : start && now - start.time < day ? 1 : 0;
    const related = test.categories.some(c => signals.categories.includes(c));
    const preference = Math.max(0, ...test.categories.map(c => taste.get(c) ?? 0)) / peak;
    const weekly = signals.weekly.indexOf(test.slug);
    const repeats = actions.filter(e => e.action === "SEEN").length;
    const position = signals.next?.indexOf(test.slug) ?? -1;
    const transition = position < 0 ? 0 : 20 / (position + 1);
    const score = transition + 25 * preference + (related ? 20 : 0) + (weekly < 0 ? 0 : 15 / (weekly + 1))
      + (test.isNew ? 10 : 0) + (seen ? -Math.min(60, 15 * repeats) : 10);
    return { test, tier, last: done?.time ?? seen?.time ?? 0, related, preference, score, transition };
  });
  const picked: TestSummary[] = [];
  while (picked.length < limit && ranked.length) {
    // 후보가 한 바퀴 돌면 가장 오래전에 보여준 묶음부터 다시 연다.
    ranked.sort((a, b) => a.tier - b.tier || a.last - b.last);
    const first = ranked[0];
    const available = ranked.filter(r => r.tier === first.tier && (!first.last || r.last <= first.last + 1000));
    const used = picked.flatMap(t => t.categories.slice(0, 1));
    const varied = available.filter(r => used.filter(c => c === r.test.categories[0]).length < 2);
    const choices = varied.length ? varied : available;
    const value = (r: typeof first) => {
      if (picked.length === limit - 1) return used.includes(r.test.categories[0]) ? 0 : 40;
      if (!picked.length) return r.score + (r.related ? 50 : 0);
      if (picked.length === 1) return r.score + r.preference * 40;
      return r.score + 4 * r.transition;
    };
    const best = Math.max(...choices.map(value));
    const top = choices.filter(r => value(r) >= best - 15);
    const weight = (r: typeof first) => 16 + value(r) - best;
    let roll = Math.random() * top.reduce((sum, r) => sum + weight(r), 0);
    const chosen = top.find(r => (roll -= weight(r)) <= 0) ?? top[0];
    picked.push(chosen.test);
    ranked.splice(ranked.indexOf(chosen), 1);
  }
  return picked;
}

export function choose(pool: TestSummary[], source: string, page: string | null, limit: number, signals = empty) {
  const now = Date.now();
  if (page === null) return selectTests(pool, source, limit, history(now), now, signals);
  try {
    const stored = JSON.parse(sessionStorage.getItem(key) ?? "[]");
    if (Array.isArray(stored)) snapshots = stored;
  } catch {}
  snapshots = snapshots.filter(s => typeof s?.page === "string" && Array.isArray(s.items) && now - s.time < day);
  const saved = snapshots.find(s => s.page === page);
  const restored = saved?.items.flatMap(slug => pool.filter(t => t.slug === slug && slug !== source));
  if (restored && restored.length === Math.min(pool.length, limit) && new Set(restored).size === restored.length) return restored;
  const tests = selectTests(pool, source, limit, history(now), now, signals);
  snapshots = [...snapshots.filter(s => s.page !== page), { page, items: tests.map(t => t.slug), time: now }].slice(-32);
  try { sessionStorage.setItem(key, JSON.stringify(snapshots)); } catch {}
  return tests;
}
