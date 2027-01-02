import { z } from "zod";
import type { ReferrerSource } from "../analytics";
import type { FunnelRow, GrowthData } from "./growth-schema";

export const metrics = ["views", "starts", "completions", "shares"] as const;
export type Metric = typeof metrics[number];
export const labels = { views: "조회수", starts: "시작 수", completions: "완료 수", shares: "공유 수" };
const count = z.int().nonnegative();
const day = z.object({
  date: z.iso.date(), views: count, starts: count, completions: count, shares: count, tracked: z.boolean(),
});
export const dashboardSchema = z.object({
  today: z.iso.date(),
  games: z.array(z.object({
    slug: z.string(), title: z.string(), image: z.string().nullish(), days: z.array(day),
  })),
});
export type DashboardData = z.infer<typeof dashboardSchema>;
export type Game = DashboardData["games"][number];
export type Period = { from: string; to: string };
export const formatCount = (n: number | null) => n === null ? "—" : n.toLocaleString("ko-KR");

// 서버가 이미 한국 날짜로 잘라 준 값을 브라우저 시간대와 무관하게 계산한다.
const DAY = 86_400_000;
export function shift(date: string, days: number) {
  return new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10);
}

export function summarize(game: Game, { from, to }: Period, connected?: string) {
  const tracked = game.days.find(d => d.tracked)?.date;
  const since = connected && (!tracked || connected < tracked) ? connected : tracked;
  const values = { views: 0, starts: 0, completions: 0, shares: 0 };
  for (const d of game.days) {
    if (d.date >= from && d.date <= to) for (const m of metrics) values[m] += d[m];
  }
  const active = since && since <= to;
  return { ...game, since, totals: {
    views: values.views, starts: active ? values.starts : null, completions: active ? values.completions : null,
    shares: active || values.shares ? values.shares : null,
  }};
}

type Summary = ReturnType<typeof summarize>;

export function ranking(games: Game[], period: Period, metric: Metric) {
  return games.map(g => summarize(g, period)).sort((a, b) =>
    (b.totals[metric] ?? -1) - (a.totals[metric] ?? -1) ||
    b.totals.views - a.totals.views || a.slug.localeCompare(b.slug));
}

export function periodDays(period: Period) {
  return 1 + (Date.parse(period.to) - Date.parse(period.from)) / DAY;
}

type ChartPeriod = Period & Partial<Pick<GrowthData, "priorFrom" | "priorTo">>;

function dailySeries(period: ChartPeriod, value: (date: string) => number | null) {
  const size = periodDays(period);
  const from = period.priorFrom === undefined ? shift(period.from, -size) : period.priorFrom;
  const count = from && period.priorTo ? periodDays({ from, to: period.priorTo }) : from ? size : 0;
  return Array.from({ length: Math.max(size, count) }, (_, i) => {
    const date = i < size ? shift(period.from, i) : null;
    const prior = from && i < count ? shift(from, i) : null;
    return { date, prior, current: date ? value(date) : null, previous: prior ? value(prior) : null };
  });
}

export function series(game: Summary, period: ChartPeriod, metric: Metric) {
  const days = new Map(game.days.map(d => [d.date, d]));
  function value(date: string) {
    const n = days.get(date)?.[metric] ?? 0;
    if (metric === "views" || n || (game.since && date >= game.since)) return n;
    return null;
  }
  return dailySeries(period, value);
}

export function csvFile(rows: (string | number | null)[][]) {
  function cell(raw: string | number | null) {
    const value = String(raw ?? "").replace(/^(?=\s*[=+@-])/, "'").replaceAll('"', '""');
    return '"' + value + '"';
  }
  return "\uFEFF" + rows.map(row => row.map(cell).join(",")).join("\r\n");
}

export function exportCsv(rows: Summary[], period: Period) {
  return csvFile([
    ["순위", "게임", "시작일", "종료일", ...metrics.map(m => labels[m]), "수집 시작일"],
    ...rows.map((r, i) => [i + 1, r.title, period.from, period.to, ...metrics.map(m => r.totals[m]), r.since ?? null]),
  ]);
}

export function kst(instant: string) {
  // Instant에는 Z가 있고 서버의 LocalDateTime은 UTC이지만 오프셋이 없다.
  const utc = /Z$|[+-]\d\d:\d\d$/.test(instant) ? instant : instant + "Z";
  return new Date(Date.parse(utc) + 9 * 3_600_000).toISOString().slice(0, 19).replace("T", " ");
}

export function preset(today: string, opening: string, days: number): Period {
  const from = days ? shift(today, 1 - days) : opening;
  return { from: from < opening ? opening : from, to: today };
}

export const presets = [["1", "오늘"], ["yesterday", "어제"], ["7", "7일"], ["30", "30일"], ["0", "전체"]] as const;
export type DashboardRange = typeof presets[number][0] | "custom";

export function presetPeriod(range: Exclude<DashboardRange, "custom">, today: string, first: string): Period {
  if (range !== "yesterday") return preset(today, first, Number(range));
  const yesterday = shift(today, -1);
  return { from: yesterday, to: yesterday };
}

// 공유한 날짜가 자정 이후에도 고정되도록 현재 날짜와 일치하는 프리셋만 표시한다.
export function restoredRange(hint: unknown, period: Period, today: string, first: string): DashboardRange {
  const key = presets.find(([id]) => id === hint)?.[0];
  if (!key) return "custom";
  const expected = presetPeriod(key, today, first);
  return expected.from === period.from && expected.to === period.to ? key : "custom";
}

export function calendarDays(month: string) {
  const start = month + "-01";
  const offset = new Date(start).getUTCDay();
  const last = new Date(Date.parse(start) + 31 * DAY);
  last.setUTCDate(0);
  return Array.from({ length: offset + last.getUTCDate() }, (_, i) => i < offset ? "" : shift(start, i - offset));
}

export function rangeText({ from, to }: Period) {
  const start = from.replaceAll("-", ".");
  if (from === to) return start;
  const end = (from.slice(0,4) === to.slice(0,4) ? to.slice(5) : to).replaceAll("-", ".");
  return start + " – " + end;
}

// 두 응답에 포함된 자동 비교 기록을 제외하고 겹치는 날짜는 조회 기간에서 한 번만 가져온다.
export function compareReports(current: GrowthData, comparison: GrowthData): GrowthData {
  const selected = (day: string) => current.from <= day && day <= current.to;
  const extra = (day: string) => !selected(day) && comparison.from <= day && day <= comparison.to;
  const bySlug = new Map(comparison.games.map(game => [game.slug, game.days]));
  return {
    ...current,
    priorFrom: comparison.from,
    priorTo: comparison.to,
    priorAudience: comparison.audience,
    games: current.games.map(game => ({
      ...game,
      days: [...game.days.filter(d => selected(d.date)), ...(bySlug.get(game.slug) ?? []).filter(d => extra(d.date))]
        .sort((a, b) => a.date.localeCompare(b.date)),
    })),
    funnels: [...current.funnels.filter(r => selected(r.day)), ...comparison.funnels.filter(r => extra(r.day))],
    dailyVisitors: [...current.dailyVisitors.filter(r => selected(r.day)), ...comparison.dailyVisitors.filter(r => extra(r.day))],
  };
}

export function priorPeriod(data: GrowthData): Period | undefined {
  return data.priorFrom && data.priorTo ? { from: data.priorFrom, to: data.priorTo } : undefined;
}

export const ratio = (n: number, d: number) => d > 0 ? n / d : null;
export const percent = (r: number | null) => r === null ? "—" : (r * 100).toFixed(1) + "%";
export function duration(ms: number | null) {
  if (ms === null) return "—";
  if (ms < 59_950) return (ms / 1_000).toFixed(1) + "초";
  const seconds = Math.round(ms / 1_000);
  return Math.floor(seconds / 60) + "분 " + seconds % 60 + "초";
}

export function funnel(rows: FunnelRow[], { from, to }: Period) {
  const total = { details: 0, entries: 0, started: 0, finished: 0, shared: 0,
    plays: 0, completedPlays: 0, sharedPlays: 0, timedPlays: 0, elapsedMs: 0 };
  const keys = Object.keys(total) as (keyof typeof total)[];
  for (const row of rows) {
    if (row.day < from || row.day > to) continue;
    for (const key of keys) total[key] += row[key];
  }
  return {
    ...total,
    startRate: ratio(total.started, total.entries),
    completionRate: ratio(total.finished, total.started),
    shareRate: ratio(total.shared, total.finished),
    average: ratio(total.elapsedMs, total.timedPlays),
  };
}

export type Funnel = ReturnType<typeof funnel>;

export function gameReports(data: GrowthData) {
  const previous = priorPeriod(data);
  const catalog = new Map(data.catalog.map(c => [c.slug, c]));
  const byGame = new Map<string, FunnelRow[]>();
  for (const row of data.funnels) {
    const list = byGame.get(row.slug) ?? [];
    list.push(row);
    byGame.set(row.slug, list);
  }
  return data.games.map(game => {
    const info = catalog.get(game.slug);
    const rows = byGame.get(game.slug) ?? [];
    const connected = info?.connectedAt ? kst(info.connectedAt).slice(0, 10) : undefined;
    const current = summarize(game, data, connected);
    const live = !!connected || rows.some(row => row.started > 0);
    const referrals = data.referrals.filter(r => r.slug === game.slug);
    return {
      ...current, info, rows, live,
      pending: !live && game.slug === "meme-second-half-2026",
      funnel: funnel(rows, data),
      prior: previous ? summarize(game, previous, connected).totals : null,
      priorFunnel: previous ? funnel(rows, previous) : null,
      referrals: referrals.reduce((sum, r) => sum + r.sessions, 0),
      referredStarts: referrals.reduce((sum, r) => sum + r.started, 0),
    };
  });
}

export type Report = ReturnType<typeof gameReports>[number];
export type SortKey = Metric | "startRate" | "completionRate" | "shareRate" | "average" | "referrals";

export function sortReports(rows: Report[], key: SortKey, descending: boolean) {
  function value(row: Report) {
    if (key === "referrals") return row.referrals;
    if (key === "startRate" || key === "completionRate" || key === "shareRate" || key === "average") return row.funnel[key];
    return row.totals[key];
  }
  return rows.slice().sort((a, b) => {
    const left = value(a), right = value(b);
    if (left === null && right !== null) return 1;
    if (right === null && left !== null) return -1;
    return ((left ?? 0) - (right ?? 0)) * (descending ? -1 : 1)
      || b.totals.views - a.totals.views || a.title.localeCompare(b.title, "ko");
  });
}

export function growthCsv(rows: Report[], period: Period & { identityFrom?: string }) {
  const expired = period.identityFrom && period.from < period.identityFrom;
  return csvFile([
    ["게임", "분류", "시작일", "종료일", ...metrics.map(m => labels[m]), "연동 방문", "시작 방문", "완료 방문",
      "공유 방문", "시작률", "완료율", "공유율", "평균 완료 시간(ms)", "공유 유입", "유입 후 시작", "연동 상태"],
    ...rows.map(r => [r.title, r.info?.categories ?? "", period.from, period.to, ...metrics.map(m => r.totals[m]),
      r.funnel.entries, r.funnel.started, r.funnel.finished, r.funnel.shared,
      ...[r.funnel.startRate, r.funnel.completionRate, r.funnel.shareRate].map(v => v === null ? null : percent(v)),
      r.funnel.average === null ? null : Math.round(r.funnel.average), expired ? null : r.referrals, expired ? null : r.referredStarts,
      r.live ? "연동" : r.pending ? "미연동" : "수집 대기"]),
  ]);
}

/** 한 게임을 여러 번 플레이한 건수는 일별 원본 그대로 더한다. 방문 전환율은 funnel에서 따로 계산한다. */
export function totalGame(rows: Report[]): Game {
  const days = new Map<string, Game["days"][number]>();
  for (const row of rows) {
    if (row.since && !days.has(row.since)) {
      days.set(row.since, { date: row.since, views: 0, starts: 0, completions: 0, shares: 0, tracked: true });
    }
    for (const d of row.days) {
      const current = days.get(d.date);
      if (!current) days.set(d.date, { ...d });
      else {
        for (const metric of metrics) current[metric] += d[metric];
        current.tracked ||= d.tracked || d.date === row.since;
      }
    }
    if (row.since) days.get(row.since)!.tracked = true;
  }
  return { slug: "", title: "전체 게임", days: Array.from(days.values()).sort((a,b) => a.date.localeCompare(b.date)) };
}

export function visitorSeries(data: GrowthData, key: "visitors" | "newVisitors" | "returning") {
  const days = new Map(data.dailyVisitors.map(d => [d.day, d]));
  const since = data.trackingSince && kst(data.trackingSince).slice(0, 10);
  function value(day: string) {
    if (!since || day < since || day < data.identityFrom) return null;
    const d = days.get(day);
    return d ? key === "returning" ? d.visitors - d.newVisitors : d[key] : 0;
  }
  return dailySeries(data, value);
}

// 예전 10~14번도 박자 감각이다. 새 순발력 4·5판(15·16번)과 섞이지 않게
// 관리자 표와 CSV에서만 현재 16라운드 기준으로 맞춘다.
function firstBiteStep(step: number) {
  if (step >= 10 && step <= 14) return step + 2;
  if (step >= 15 && step <= 21) return step - 5;
  return step;
}

export function firstBiteLabel(step: number) {
  if (step <= 3) return "비율 감각 " + step + "라운드";
  if (step <= 6) return "한계 감각 " + (step - 3) + "라운드";
  if (step <= 11) return "순발력 " + (step - 6) + "라운드";
  return "박자 감각 " + (step - 11) + "라운드";
}

export function stepSummary(input: GrowthData["steps"]) {
  const rows = new Map<number, {
    step: number; reached: number; answered: number; graded: number; right: number; timed: number;
    elapsedMs: number; unfinished: number; options: Map<number, number>;
  }>();
  for (const s of input) {
    const step = s.slug === "first-bite-exam" ? firstBiteStep(s.step) : s.step;
    const row = rows.get(step) ?? { step, reached: 0, answered: 0, graded: 0, right: 0,
      timed: 0, elapsedMs: 0, unfinished: 0, options: new Map<number, number>() };
    row.reached += s.reached;
    row.unfinished += s.lastUnfinished;
    row.timed += s.timed;
    row.elapsedMs += s.elapsedMs;
    if (s.correct !== null || s.optionNo !== null) row.answered += s.reached;
    if (s.correct !== null) row.graded += s.reached;
    if (s.correct) row.right += s.reached;
    if (s.optionNo !== null) row.options.set(s.optionNo, (row.options.get(s.optionNo) ?? 0) + s.reached);
    rows.set(step, row);
  }
  return Array.from(rows.values()).sort((a, b) => a.step - b.step);
}

export function choiceLabel(slug: string, option: number) {
  if (slug === "first-bite-exam") return ["100점", "90~99점", "75~89점", "50~74점", "1~49점", "0점"][option - 1] ?? "기타";
  if (slug !== "protocol-zero") return option + "번";
  const mask = option - 1;
  const selected = Array.from({ length: 8 }, (_, i) => (mask & (1 << i)) ? i + 1 : 0).filter(Boolean);
  return selected.length ? selected.join("·") + "번" : "미선택";
}

export function channelRows(data: GrowthData, slug?: string) {
  const channels = new Map<string, {
    channel: string; actions: number; confirmed: number; sessions: number; started: number; finished: number; shared: number;
  }>();
  function get(channel: string) {
    const row = channels.get(channel) ?? { channel, actions: 0, confirmed: 0, sessions: 0, started: 0, finished: 0, shared: 0 };
    channels.set(channel, row);
    return row;
  }
  for (const row of data.shares) {
    if (slug && row.slug !== slug) continue;
    const c = get(row.channel);
    c.actions += row.actions;
    c.confirmed += row.confirmed;
  }
  for (const row of data.referrals) {
    if (slug && row.slug !== slug) continue;
    const c = get(row.channel);
    c.sessions += row.sessions;
    c.started += row.started;
    c.finished += row.finished;
    c.shared += row.shared;
  }
  return Array.from(channels.values()).sort((a, b) => b.sessions - a.sessions || b.actions - a.actions);
}

const sourceNames: Record<ReferrerSource, string> = {
  INSTAGRAM: "인스타그램", THREADS: "스레드", FACEBOOK: "페이스북", X: "X(트위터)",
  YOUTUBE: "유튜브", TIKTOK: "틱톡", KAKAO: "카카오", NAVER_SEARCH: "네이버 검색",
  NAVER_BLOG: "네이버 블로그", NAVER_CAFE: "네이버 카페", NAVER: "네이버 기타",
  GOOGLE: "구글", DAUM: "다음", BING: "빙", FMKOREA: "에펨코리아", DCINSIDE: "디시인사이드",
  THEQOO: "더쿠", EVERYTIME: "에브리타임", REDDIT: "레딧", OTHER: "기타 외부", UNKNOWN: "직접 접속·출처 불명",
};

export function trafficReport(data: GrowthData) {
  const sources = data.from < data.identityFrom ? [] : data.trafficSources;
  const total = sources.reduce((sum, r) => sum + r.sessions, 0);
  const unknown = sources.find(r => r.source === "UNKNOWN")?.sessions ?? 0;
  const rows = sources.map(r => ({
    ...r,
    visitors: r.visitors ?? null,
    playingVisitors: r.playingVisitors ?? null,
    label: Object.hasOwn(sourceNames, r.source) ? sourceNames[r.source as ReferrerSource] : r.source,
    portion: ratio(r.sessions, total),
    startRate: ratio(r.started, r.sessions),
    completionRate: ratio(r.finished, r.started),
    shareRate: ratio(r.shared, r.finished),
  }));
  return { rows, external: total - unknown, unknown };
}

export function trafficCsv(data: GrowthData) {
  return csvFile([
    ["시작일", "종료일", "출처", "순방문자 수", "세션 수", "플레이한 사람 수", "세션 비중", "시작 세션", "시작률", "완료 세션", "완료율", "공유 세션", "공유율"],
    ...trafficReport(data).rows.map(r => [data.from, data.to, r.label, r.visitors, r.sessions, r.playingVisitors, percent(r.portion),
      r.started, percent(r.startRate), r.finished, percent(r.completionRate), r.shared, percent(r.shareRate)]),
  ]);
}

export function visitorCsv(data: GrowthData) {
  const visitors = visitorSeries(data, "visitors");
  const fresh = visitorSeries(data, "newVisitors");
  const returning = visitorSeries(data, "returning");
  return csvFile([
    ["날짜(한국 시간)", "방문자 수", "신규 방문자", "재방문자"],
    ...visitors.slice(0, periodDays(data)).map((v,i) => [v.date!, v.current, fresh[i].current, returning[i].current]),
  ]);
}

export function stepCsv(game: Game, period: Period, rows: ReturnType<typeof stepSummary>) {
  return csvFile([
    ["게임", "시작일", "종료일", "단계", "도달", "첫 응답", "채점", "정답", "누적 응답 시간(ms)", "시간 기록", "미완료", "선택 분포(건)"],
    ...rows.map(s => [game.title, period.from, period.to, s.step, s.reached, s.answered, s.graded, s.right,
      s.elapsedMs, s.timed, s.unfinished,
      Array.from(s.options, ([key,n]) => choiceLabel(game.slug,key) + " " + n + "건").join(" / ")]),
  ]);
}

export function recommendationStats(data: GrowthData) {
  const report = data.recommendations;
  if (!report) return null;
  const totals = { impressions: 0, clicks: 0, starts: 0, finishes: 0, repeats: 0 };
  const covered = new Set<string>();
  for (const card of report.cards) {
    for (const key of Object.keys(totals) as (keyof typeof totals)[]) totals[key] += card[key];
    covered.add(card.target);
  }
  const completions = report.paths.reduce((sum,p) => sum + p.plays, 0);
  const paths = report.paths.filter(p => p.target);
  const continued = paths.reduce((sum,p) => sum + p.plays, 0);
  return { ...totals, paths, completions, continued, coverage: covered.size,
    clickRate: ratio(totals.clicks, totals.impressions), startRate: ratio(totals.starts, totals.clicks),
    finishRate: ratio(totals.finishes, totals.starts), repeatRate: ratio(totals.repeats, totals.impressions),
    continuationRate: ratio(continued, completions), playsPerPlayer: ratio(report.players.plays, report.players.players) };
}

export function recommendationCsv(data: GrowthData) {
  const names = new Map(data.games.map(g => [g.slug, g.title]));
  return csvFile([
    ["시작일","종료일","추천 위치","출발 테스트","추천 테스트","노출","클릭","시작","완료"],
    ...(data.recommendations?.cards ?? []).map(c => [data.from,data.to,c.placement === "RESULT" ? "결과" : "상세",
      names.get(c.source) ?? c.source, names.get(c.target) ?? c.target, c.impressions,c.clicks,c.starts,c.finishes]),
  ]);
}
