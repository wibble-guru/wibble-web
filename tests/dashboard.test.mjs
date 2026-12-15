import test from "node:test";
import assert from "node:assert/strict";
import { exportCsv, ranking, series, shift } from "../src/lib/admin/dashboard.ts";

const period = { from: "2026-12-31", to: "2027-01-02" };
const day = { date: "2027-01-01", views: 5, starts: 4, completions: 3, shares: 2, tracked: true };
const games = [
  { slug: "a", title: ' =A1,"가"', days: [{ ...day, date: "2026-12-28", tracked: false, starts: 0 }, day] },
  { slug: "b", title: "나", days: [] },
  { slug: "c", title: "다", days: [{ ...day, views: 10, shares: 0 }] },
];

test("직전 기간을 같은 길이로 맞추고 한국 날짜 경계를 포함한다", () => {
  assert.equal(shift("2024-03-01", -1), "2024-02-29");
  const [a] = ranking(games, period, "shares");
  const points = series(a, period, "views");
  assert.deepEqual(points.map(p => p.current), [0, 5, 0]);
  assert.deepEqual(points.map(p => p.previous), [5, 0, 0]);
  assert.equal(points[2].prior, "2026-12-30");
  assert.deepEqual(series(a, period, "starts").map(p => p.current), [null, 4, 0]);
});

test("지표별 정렬, 실제 0과 미수집 구분, CSV 수식과 따옴표 처리", () => {
  const rows = ranking(games, period, "shares");
  assert.deepEqual(rows.map(g => g.totals.shares), [2, 0, null]);
  assert.deepEqual(ranking(games, period, "views").map(g => g.slug), ["c", "a", "b"]);
  assert.ok(exportCsv(rows, period).includes(`"' =A1,""가"""`));
});
