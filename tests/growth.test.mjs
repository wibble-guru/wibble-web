import test from "node:test";
import assert from "node:assert/strict";
import { trafficCsv, trafficReport, compareReports, series, calendarDays, presetPeriod, restoredRange, channelRows, choiceLabel, duration, firstBiteLabel, funnel, gameReports, growthCsv, kst, percent, preset, ratio,
  sortReports, stepCsv, stepSummary, totalGame, summarize, visitorCsv, visitorSeries } from "../src/lib/admin/dashboard.ts";
import { opportunities, quadrants } from "../src/lib/admin/opportunities.ts";

const day = "2026-12-16";
const first = "2026-12-15";
const game = "satoori-exam";
const meme = "meme-second-half-2026";
const entry = { slug: game, day, device: "MOBILE", details: 11, entries: 10, started: 8, finished: 5, shared: 1,
  plays: 12, completedPlays: 7, sharedPlays: 2, timedPlays: 6, elapsedMs: 63000 };
const count = { date: day, views: 11, starts: 12, completions: 7, shares: 3, tracked: true };
const data = {
  trackingSince: first + "T07:00:00Z", identityFrom: first,
  from: day, to: day, priorFrom: first, priorTo: first,
  funnels: [entry, { ...entry, day: first, details: 90, entries: 90 }],
  catalog: [{ slug: game, connectedAt: first + "T06:42:01.123456" }, { slug: meme, connectedAt: null }],
  games: [
    { slug: game, title: "사투리 고사", days: [{ ...count, date: first, views: 90 }, count] },
    { slug: meme, title: " =CSV", days: [{ date: day, views: 5, starts: 0, completions: 0, shares: 0, tracked: false }] },
  ],
  referrals: [{ slug: game, channel: "COPY", sessions: 2, started: 1, finished: 0, shared: 0 }],
  shares: [{ slug: game, channel: "COPY", actions: 3, confirmed: 0 }],
};

test("기간은 한국 날짜로 정확히 자르고 시작일 이전의 방문은 비교에만 사용한다", () => {
  assert.equal(kst("2026-12-15T05:15:07Z"), "2026-12-15 14:15:07");
  assert.equal(kst("2026-12-15T15:00:00.654321"), "2026-12-16 00:00:00");
  assert.deepEqual(preset(day, first, 30), { from: first, to: day });
  assert.deepEqual(preset(day, first, 1), { from: day, to: day });
  const rows = gameReports(data);
  assert.equal(rows[0].prior.views, 90);
  assert.equal(rows[0].funnel.details, 11);
  assert.equal(rows[0].funnel.startRate, 0.8);
  assert.equal(rows[0].funnel.completionRate, 5/8);
  assert.equal(rows[0].funnel.shareRate, 0.2);
  assert.equal(rows[0].funnel.average, 10500);
  assert.equal(rows[0].referrals, 2);
  assert.equal(rows[0].referredStarts, 1);
  const all = summarize(totalGame(rows), data);
  assert.deepEqual(all.totals, { views: 16, starts: 12, completions: 7, shares: 3 });
});

test("연동 전 게임은 조회수만 반영하고 첫 신호부터 미연동 표시를 해제한다", () => {
  const rows = gameReports(data);
  assert.equal(rows[1].pending, true);
  assert.equal(rows[1].totals.starts, null);
  assert.equal(rows[1].funnel.startRate, null);
  assert.equal(sortReports(rows, "startRate", false)[0].slug, game);
  assert.ok(growthCsv(rows, data).includes(`"' =CSV"`));
  const after = gameReports({ ...data, catalog: [{slug:meme, connectedAt: day + "T02:00:00"}] });
  assert.equal(after[1].pending, false);
  assert.equal(after[1].totals.starts, 0);
  assert.equal(after[1].funnel.startRate, null);
  assert.equal(percent(ratio(0,0)), "—");
  assert.equal(percent(ratio(0,1)), "0.0%");
  assert.equal(duration(59998), "1분 0초");
});

test("방문자가 집계되지 않은 날짜와 0건을 구분하고 일별 재방문을 계산한다", () => {
  const days = visitorSeries({ ...data, dailyVisitors: [{day, visitors: 8, newVisitors: 5}] }, "returning");
  assert.deepEqual(days[0], {date: day, prior: first, current: 3, previous: 0});
  const missing = visitorSeries({ ...data, identityFrom: day, dailyVisitors: [] }, "visitors");
  assert.equal(missing[0].previous, null);
});

test("문항별 단계 도달, 미완료, 정답률 분모와 선택 응답을 따로 합산한다", () => {
  const base = { step: 3, optionNo: 2, correct: false, reached: 2, timed: 2, elapsedMs: 2000, lastUnfinished: 0 };
  const [row] = stepSummary([base, { ...base, correct: true, optionNo: 1 },
    { ...base, correct: null, optionNo: null, timed: 0, elapsedMs: 0, lastUnfinished: 2 }]);
  assert.deepEqual([row.reached,row.answered,row.graded,row.right,row.unfinished,row.options.get(1)], [6,4,4,2,2,2]);
  assert.deepEqual([1,2,3,4,5,6].map(n => choiceLabel("first-bite-exam", n)),
    ["100점", "90~99점", "75~89점", "50~74점", "1~49점", "0점"]);
  assert.equal(choiceLabel("protocol-zero", 6), "1·3번");
  assert.equal(choiceLabel("protocol-zero", 1), "미선택");
  assert.equal(channelRows(data)[0].sessions, 2);
  assert.equal(channelRows(data, meme).length, 0);
});

test("표본이 작은 게임의 실험 제안은 보류하고 같은 단계의 다른 게임과 비교한다", () => {
  assert.equal(quadrants(gameReports(data)), null);
  assert.equal(opportunities(gameReports(data), funnel(data.funnels,data)).length, 0);
  const traffic = [{...entry, entries:100, started:50, finished:30, shared:12},
    {...entry, slug:meme, entries:200, started:180, finished:100, shared:4}];
  const rows = gameReports({...data, funnels:traffic});
  rows[1].totals.views = 200;
  const candidate = opportunities(rows, funnel(traffic, data))[0];
  assert.equal(candidate.stage, "startRate");
  assert.equal(candidate.peers, .9);
  assert.equal(quadrants(rows).promote[0].slug,game);
  assert.equal(quadrants(rows).improve[0].slug,meme);
});

test("파일에는 선택한 정렬과 필터를 반영하고 방문자 보존 범위 밖 유입은 비워 둔다", () => {
  const rows = sortReports(gameReports(data), "views", false);
  const csv = growthCsv(rows, data);
  assert.ok(csv.indexOf("=CSV") < csv.indexOf("사투리 고사"));
  assert.ok(!growthCsv(rows.slice(1), data).includes("=CSV"));
  assert.ok(growthCsv([rows[1]], { ...data, identityFrom:"2026-12-17" }).endsWith('"","","연동"'));
  const series = visitorCsv({ ...data, dailyVisitors: [{day, visitors: 12, newVisitors: 4}] });
  assert.ok(series.endsWith('"2026-12-16","12","4","8"'));
  const steps = stepSummary([{ step: 1, optionNo: 2, correct: false, reached: 3, timed: 3, elapsedMs: 1000, lastUnfinished: 2 }]);
  assert.ok(stepCsv(rows[1], data, steps).endsWith('"1000","3","2","2번 3건"'));
});

test("어제와 직접 설정 날짜를 복원하고 자정이 지나면 고정 날짜로 표시한다", () => {
  const yesterday = presetPeriod("yesterday", "2027-01-01", first);
  assert.deepEqual(yesterday, { from: "2026-12-31", to: "2026-12-31" });
  assert.equal(restoredRange("yesterday", yesterday, "2027-01-01", first), "yesterday");
  assert.equal(restoredRange("yesterday", yesterday, "2027-01-02", first), "custom");
  assert.equal(restoredRange(undefined, yesterday, "2027-01-01", first), "custom");
  assert.equal(restoredRange("30", { from: first, to: day }, day, first), "30");
});

test("월별 달력은 일요일부터 시작하고 윤년과 연말을 구분한다", () => {
  assert.equal(calendarDays("2026-12")[2], "2026-12-01");
  assert.equal(calendarDays("2026-12").at(-1), "2026-12-31");
  assert.equal(calendarDays("2028-02").at(-1), "2028-02-29");
  assert.equal(calendarDays("2026-02").length, 28);
});

test("겹치는 비교 구간을 중복 합산하지 않고 긴 구간의 남은 날은 빈 값으로 그린다", () => {
  const current = { ...data, dailyVisitors: [{ day, visitors: 4, newVisitors: 2 }] };
  const comparison = { ...current, from: first, audience: { visitors: 9 },
    dailyVisitors: [...current.dailyVisitors, { day: first, visitors: 7, newVisitors: 7 }] };
  const report = compareReports(current, comparison);
  const [row] = gameReports(report);
  assert.equal(row.totals.views, 11);
  assert.equal(row.prior.views, 101);
  assert.equal(row.priorFunnel.details, 101);
  assert.equal(report.priorAudience.visitors, 9);
  assert.deepEqual(series(row, report, "views").map(p => [p.current, p.previous]), [[11, 90], [null, 11]]);
  assert.deepEqual(visitorSeries(report, "visitors").map(p => [p.current, p.previous]), [[4, 7], [null, 4]]);
  assert.equal(visitorCsv(report).split("\r\n").length, 2);
});

test("떨어진 비교 날짜를 기준으로 차트와 합계를 계산하고 자동 비교 기록은 제외한다", () => {
  const later = "2026-12-20";
  const other = { ...data, from: later, to: later, dailyVisitors: [], audience: null,
    games: [{ slug: game, days: [count, { ...count, date: later, views: 33 }] }],
    funnels: [entry, { ...entry, day: later, details: 44 }] };
  const report = compareReports({ ...data, from: first, dailyVisitors: [] }, other);
  const [row] = gameReports(report);
  assert.equal(row.prior.views, 33);
  assert.equal(row.priorFunnel.details, 44);
  assert.equal(row.funnel.details, 101);
  assert.deepEqual(series(row, report, "views").map(p => [p.prior, p.previous]), [[later, 33], [null, null]]);
  assert.equal(report.priorAudience, null);
});

test("감각고사 순발력 4·5판과 이전 박자 1·2판을 구분하고 같은 박자 기록을 합친다", () => {
  const row = (step, optionNo = 2) => ({ slug: "first-bite-exam", step, optionNo, correct: null,
    reached: 1, timed: 1, elapsedMs: 300, lastUnfinished: 0 });
  const legacy = Array.from({length: 14}, (_, i) => row(i + 1, 1));
  const current = [1,2,3,4,5,6,7,8,9,15,16,17,18,19,20,21].map(n => row(n));
  const rows = stepSummary([...legacy, ...current]);
  assert.deepEqual(rows.map(r => r.step), Array.from({length:16}, (_, i) => i + 1));
  assert.deepEqual(rows.map(r => firstBiteLabel(r.step)), [
    "비율 감각 1라운드", "비율 감각 2라운드", "비율 감각 3라운드",
    "한계 감각 1라운드", "한계 감각 2라운드", "한계 감각 3라운드",
    "순발력 1라운드", "순발력 2라운드", "순발력 3라운드", "순발력 4라운드", "순발력 5라운드",
    "박자 감각 1라운드", "박자 감각 2라운드", "박자 감각 3라운드", "박자 감각 4라운드", "박자 감각 5라운드",
  ]);
  for (const r of rows) {
    const isNew = r.step === 10 || r.step === 11;
    assert.equal(r.reached, isNew ? 1 : 2);
    assert.equal(r.options.get(1), isNew ? undefined : 1);
    assert.equal(r.options.get(2), 1);
  }
  assert.equal(firstBiteLabel(stepSummary(legacy)[9].step), "박자 감각 1라운드");
  assert.equal(stepSummary([{...row(15), slug: "protocol-zero"}])[0].step, 15);
});

test("외부 경로는 공유 통계와 독립적으로 조회 기간의 세션만 세고 단계별 분모를 적용한다", () => {
  const current = { ...data, trafficSources: [
    {source:"INSTAGRAM", visitors:9, playingVisitors:5, sessions:12, started:8, finished:6, shared:3},
    {source:"UNKNOWN", visitors:4, playingVisitors:0, sessions:5, started:0, finished:0, shared:0},
    {source:"OTHER", sessions:3, started:1, finished:0, shared:0},
  ] };
  const prior = { ...current, from:first, to:first, dailyVisitors:[], trafficSources:[] };
  const merged = compareReports({ ...current, dailyVisitors:[] }, prior);
  const { rows, external, unknown } = trafficReport(merged);
  assert.equal(external, 15);
  assert.equal(unknown, 5);
  assert.equal(rows[0].visitors, 9);
  assert.equal(rows[0].playingVisitors, 5);
  assert.equal(rows[1].playingVisitors, 0);
  assert.equal(rows[2].playingVisitors, null);
  assert.equal(rows[0].portion, 0.6);
  assert.equal(rows[0].startRate, 8/12);
  assert.equal(rows[0].completionRate, 6/8);
  assert.equal(rows[0].shareRate, 3/6);
  assert.equal(rows[1].completionRate, null);
  assert.equal(rows[2].shareRate, null);
  assert.match(trafficCsv(merged), /"인스타그램","9","12","5","60.0%","8","66.7%","6","75.0%","3","50.0%"/);
  assert.equal(trafficReport({ ...current, from:"2026-12-14" }).rows.length, 0);
});
