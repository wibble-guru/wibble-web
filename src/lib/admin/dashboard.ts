import { z } from "zod";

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

export function summarize(game: Game, { from, to }: Period) {
  const since = game.days.find(d => d.tracked)?.date;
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

export function series(game: Summary, period: Period, metric: Metric) {
  const days = new Map(game.days.map(d => [d.date, d]));
  function value(date: string) {
    const n = days.get(date)?.[metric] ?? 0;
    if (metric === "views" || n || (game.since && date >= game.since)) return n;
    return null;
  }
  const size = 1 + (Date.parse(period.to) - Date.parse(period.from)) / DAY;
  return Array.from({ length: size }, (_, i) => {
    const date = shift(period.from, i);
    const prior = shift(date, -size);
    return { date, prior, current: value(date), previous: value(prior) };
  });
}

export function exportCsv(rows: Summary[], period: Period) {
  function cell(raw: string | number | null) {
    const value = String(raw ?? "").replace(/^(?=\s*[=+@-])/, "'").replaceAll('"', '""');
    return '"' + value + '"';
  }
  return "\uFEFF" + [
    ["순위", "게임", "시작일", "종료일", ...metrics.map(m => labels[m]), "수집 시작일"],
    ...rows.map((r, i) => [i + 1, r.title, period.from, period.to, ...metrics.map(m => r.totals[m]), r.since ?? null]),
  ].map(row => row.map(cell).join(",")).join("\r\n");
}
