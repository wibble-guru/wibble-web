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
    && a.time <= now && now - a.time < 30 * day);
}

export function remember(slug: string, action: Action, time = Date.now()) {
  memory = [...history(time), { slug, action, time }].slice(-600);
  try { localStorage.setItem(key, JSON.stringify(memory)); } catch {}
}

export type Signals = { categories: string[]; weekly: string[] };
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

export function selectTests(pool: TestSummary[], source: string, limit: number, events: Activity[], now: number) {
  const unique = new Map(pool.map(t => [t.slug, t]));
  unique.delete(source);
  const ranked = Array.from(unique.values(), test => {
    const actions = events.filter(e => e.slug === test.slug);
    const done = actions.findLast(e => e.action === "COMPLETE");
    const seen = actions.findLast(e => e.action === "SEEN");
    const start = actions.findLast(e => e.action === "START");
    const tier = done ? 3 : seen ? 2 : start && now - start.time < day ? 1 : 0;
    return { test, tier, last: done?.time ?? seen?.time ?? 0, jitter: Math.random() };
  });
  return ranked.sort((a, b) => a.tier - b.tier || a.last - b.last || a.jitter - b.jitter)
    .slice(0, limit).map(r => r.test);
}

export function choose(pool: TestSummary[], source: string, page: string, limit: number) {
  const now = Date.now();
  try {
    const stored = JSON.parse(sessionStorage.getItem(key) ?? "[]");
    if (Array.isArray(stored)) snapshots = stored;
  } catch {}
  snapshots = snapshots.filter(s => typeof s?.page === "string" && Array.isArray(s.items) && now - s.time < day);
  const saved = snapshots.find(s => s.page === page);
  const restored = saved?.items.flatMap(slug => pool.filter(t => t.slug === slug && slug !== source));
  if (restored?.length === limit && new Set(restored).size === limit) return restored;
  const tests = selectTests(pool, source, limit, history(now), now);
  snapshots = [...snapshots.filter(s => s.page !== page), { page, items: tests.map(t => t.slug), time: now }].slice(-32);
  try { sessionStorage.setItem(key, JSON.stringify(snapshots)); } catch {}
  return tests;
}
