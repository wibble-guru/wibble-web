import type { Report, Funnel } from "./dashboard";

export const minimum = 20;
type Stage = "startRate" | "completionRate" | "shareRate";
export type Opportunity = { row: Report; stage: Stage; rate: number; peers: number; volume: number; gap: number };

const stages = [
  ["startRate", "started", "entries"],
  ["completionRate", "finished", "started"],
  ["shareRate", "shared", "finished"],
] as const;

// 다른 콘텐츠의 같은 단계와 비교한다. 분모가 너무 작으면 실험 후보를 제시하지 않는다.
export function opportunities(rows: Report[], total: Funnel) {
  const candidates: Opportunity[] = [];
  for (const row of rows) {
    for (const [stage, next, base] of stages) {
      const volume = row.funnel[base];
      const other = total[base] - volume;
      const rate = row.funnel[stage];
      if (volume < minimum || other < minimum || rate == null) continue;
      const peers = (total[next] - row.funnel[next]) / other;
      const gap = (peers - rate) * volume;
      if (peers - rate >= 0.05) candidates.push({ row, stage, rate, peers, volume, gap });
    }
  }
  return candidates.sort((a, b) => b.gap - a.gap);
}

function median(values: number[]) {
  const list = values.sort((a,b) => a - b);
  const half = Math.floor(list.length / 2);
  return list.length % 2 ? list[half] : (list[half - 1] + list[half]) / 2;
}

export function quadrants(rows: Report[]) {
  const eligible = rows.filter(row => row.funnel.finished >= minimum && row.funnel.shareRate !== null);
  if (eligible.length < 2) return null;
  const x = median(eligible.map(row => row.totals.views));
  const y = median(eligible.map(row => row.funnel.shareRate!));
  return {
    x, y,
    promote: eligible.filter(row => row.totals.views < x && row.funnel.shareRate! > y)
      .sort((a,b) => b.funnel.shareRate! - a.funnel.shareRate!),
    improve: eligible.filter(row => row.totals.views > x && row.funnel.shareRate! < y)
      .sort((a,b) => b.totals.views - a.totals.views),
  };
}
