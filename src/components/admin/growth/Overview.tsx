import { ArrowRight, ChartNoAxesColumn, CheckCheck, Eye, Forward, Play, UsersRound } from "lucide-react";
import { useMemo, useState } from "react";
import {
  formatCount as count, funnel, kst, labels, metrics, percent, priorPeriod, series, summarize, totalGame, visitorSeries,
  type Metric, type Report,
} from "@/lib/admin/dashboard";
import type { GrowthData } from "@/lib/admin/growth-schema";
import { minimum, opportunities, quadrants } from "@/lib/admin/opportunities";
import { cx } from "@/lib/format";
import { DashboardChart } from "../DashboardChart";
import { GameTable, type GameTableState } from "./GameTable";
import { Card, Conversion, Heading, link, Meter, note, split, Stats } from "./Shared";

export const explanations = {
  visitors: "선택한 기간에 위블을 한 번 이상 방문한 브라우저 수예요. 일별로는 하루에 한 번씩 세요.",
  views: "게임 상세 화면을 연 횟수예요. 실제 플레이 여부와 관계없이 집계해요.",
  starts: "게임 안에서 실제로 시작한 횟수예요. 한 방문에서 다시 시작한 판도 포함해요.",
  completions: "새 결과에 도달한 횟수예요. 이전 결과를 다시 열면 제외해요.",
  shares: "기기 공유 성공 응답과 카카오 전송 확인을 더해요. 링크 복사와 취소는 제외해요.",
};
const suggestions = {
  startRate: ["시작률", "표지 문구와 시작 버튼을 바꿔 첫 화면에서의 반응을 비교해 보세요."],
  completionRate: ["완료율", "미완료가 집중된 단계부터 문항 길이와 난이도를 점검해 보세요."],
  shareRate: ["공유율", "결과별 공유율을 보고 공유 문구나 카드 구성을 다르게 시험해 보세요."],
};
const icons = [Eye, Play, CheckCheck, Forward];

function Actions({ data, rows, open }: { data: GrowthData; rows: Report[]; open: (slug: string) => void }) {
  const total = funnel(data.funnels, data);
  const candidate = opportunities(rows, total)[0];
  const promote = quadrants(rows)?.promote[0];
  const best = rows.filter(r => !r.pending).sort((a, b) => b.funnel.entries - a.funnel.entries || b.totals.views - a.totals.views)[0];
  const pending = rows.find(row => row.pending);
  const low = (best?.funnel.entries ?? 0) < minimum || total.entries - (best?.funnel.entries ?? 0) < minimum;
  return <Card>
    <div className="flex flex-wrap items-center gap-2">
      <ChartNoAxesColumn size={20} className="text-primary" />
      <Heading title="다음 실험" />
      {!candidate && !promote && low && <span className="rounded-sm bg-brand-50 px-2 py-1 text-label-s font-bold text-brand-600">표본 수집 중</span>}
    </div>
    {candidate || promote ? <div className="grid gap-4 sm:grid-cols-[repeat(auto-fit,minmax(280px,1fr))]">
      {candidate && <div className="flex flex-col items-start gap-2 rounded-lg bg-[#f4f8fe] p-4">
        <h3 className="text-subtitle-s">{candidate.row.title} · {suggestions[candidate.stage][0]} 개선</h3>
        <p className="text-body-s text-ink-2">대상 방문 {count(candidate.volume)}건의 전환율은 <b>{percent(candidate.rate)}</b>로, 다른 게임의 {percent(candidate.peers)}보다 {((candidate.peers - candidate.rate) * 100).toFixed(1)}%p 낮아요. {suggestions[candidate.stage][1]}</p>
        <button type="button" className={cx(link, "mt-auto")} onClick={() => open(candidate.row.slug)}>단계별 분석 <ArrowRight size={15} /></button>
      </div>}
      {promote && <div className="flex flex-col items-start gap-2 rounded-lg bg-[#eefaf7] p-4">
        <h3 className="text-subtitle-s">{promote.title} · 노출 확대</h3>
        <p className="text-body-s text-ink-2">조회수 {count(promote.totals.views)}회로 중앙값보다 낮지만, 완료 방문 {count(promote.funnel.finished)}건 중 공유율은 <b>{percent(promote.funnel.shareRate)}</b>로 중앙값을 넘었어요. 추천 영역에 노출한 뒤 공유 유입을 비교해 보세요.</p>
        <button type="button" className={cx(link, "mt-auto")} onClick={() => open(promote.slug)}>공유 경로 확인 <ArrowRight size={15} /></button>
      </div>}
    </div> :
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="max-w-[680px] text-body-s text-ink-2">{low ?
          "게임과 비교군에 각각 연동 방문이 " + minimum + "건 이상 쌓이면 시작률을 비교해요. 완료율과 공유율도 직전 단계에서 같은 기준을 적용해요." :
          "현재 비교 기준에 해당하는 개선 후보가 없어요. 콘텐츠 분석에서 게임별 미완료 단계와 공유 성과를 확인해 보세요."}</p>
        {best && best.funnel.entries < minimum && <div className="w-full sm:w-60">
          <div className="mb-2 flex items-center justify-between gap-3 text-label">
            <button type="button" className={cx(link, "min-w-0")} onClick={() => open(best.slug)}><span className="truncate">{best.title}</span></button>
            <b className="shrink-0">{count(best.funnel.entries)} / {minimum}건</b>
          </div>
          <Meter value={Math.min(1,best.funnel.entries / minimum)} />
        </div>}
      </div>}
    {(candidate || promote) && <p className={note}>단계별 분모가 각각 {minimum}건 이상이고 다른 게임보다 5%p 이상 낮은 항목 중 전환 격차가 큰 후보를 표시해요. 노출 확대는 완료 방문 {minimum}건 이상인 게임의 중앙값과 비교해요. 원인은 실험으로 확인해 주세요.</p>}
    {pending && <p className={cx(note, "flex flex-wrap items-center gap-2 border-t border-line pt-3")}>
      <span className="rounded-sm bg-warn-bg px-2 py-0.5 font-bold text-warn-fg">미연동</span>
      <span>{pending.title}는 첫 연동 신호가 들어올 때까지 조회수를 유지하고 게임 전환율에서 제외해요.</span>
    </p>}
  </Card>;
}

export function Overview({ data, rows, open, table }: { table: GameTableState; data: GrowthData; rows: Report[]; open: (slug: string) => void }) {
  const [metric, setMetric] = useState<Metric | "visitors">("views");
  const all = useMemo(() => totalGame(rows), [rows]);
  const current = summarize(all, data);
  const prior = priorPeriod(data);
  const before = prior && summarize(all, prior);
  const points = metric === "visitors" ? visitorSeries(data, "visitors") : series(current, data, metric);
  const label = metric === "visitors" ? "방문자 수" : labels[metric];
  return <>
    <Stats selected={metric === "visitors" ? 0 : metrics.indexOf(metric) + 1}
      onSelect={i => setMetric(i === 0 ? "visitors" : metrics[i-1])}
      items={[
        { label: "방문자 수", value: data.audience?.visitors ?? null, prior: data.priorAudience?.visitors, icon: UsersRound },
        ...metrics.map((m,i) => ({ label: labels[m], value: current.totals[m], prior: before?.totals[m], icon: icons[i] })),
      ]} />
    <div className={split}>
      <Card>
        <DashboardChart points={points} compare={!!prior} label={label} />
        <p className={cx(note, "mt-auto")}>{explanations[metric]}</p>
      </Card>
      <Conversion value={funnel(data.funnels, data)} prior={prior && funnel(data.funnels, prior)} />
    </div>
    {data.from === kst(data.openedAt).slice(0,10) && <p className={cx(note, "-mt-1 px-1")}>
      첫날은 {kst(data.openedAt).slice(11)}부터 집계해요. {data.trackingSince ? "방문자와 전환은 " + kst(data.trackingSince).slice(5,16).replace("-", ".") + "부터 기록했어요." : "첫 방문이 들어오면 방문자와 전환 집계가 시작돼요."}
    </p>}
    <Actions data={data} rows={rows} open={open} />
    <GameTable table={table} open={open} expired={data.from < data.identityFrom} />
  </>;
}
