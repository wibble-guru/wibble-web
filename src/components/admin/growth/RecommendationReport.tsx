import { useState } from "react";
import { formatCount as count, percent, ratio, recommendationStats } from "@/lib/admin/dashboard";
import type { GrowthData } from "@/lib/admin/growth-schema";
import { Card, Heading, Empty, Table, note, link } from "./Shared";

export function RecommendationReport({ data }: { data: GrowthData }) {
  const [expanded, setExpanded] = useState(false);
  const [allPaths, setAllPaths] = useState(false);
  const stats = recommendationStats(data);
  const report = data.recommendations;
  if (!stats || !report) return <Card><Heading title="추천 성과" /><Empty>
    {data.from < data.identityFrom ? data.identityFrom + " 이후의 기간을 선택해 주세요." : "추천 통계를 아직 불러올 수 없어요."}
  </Empty></Card>;
  const names = new Map(data.games.map(g => [g.slug, g.title]));
  const metrics = [
    ["카드 노출", count(stats.impressions), "카드별 최초 노출"],
    ["클릭률", percent(stats.clickRate), count(stats.clicks) + "회 클릭 / 노출"],
    ["시작률", percent(stats.startRate), count(stats.starts) + "회 시작 / 클릭"],
    ["완료율", percent(stats.finishRate), count(stats.finishes) + "회 완료 / 시작"],
  ];
  return <>
    <Card>
      <Heading title="추천에서 플레이까지" sub="카드가 절반 이상 보이거나 클릭되면 노출로 세요. 같은 탭에서 1분 안에 추천으로 들어간 방문은 다시 플레이해도 한 번만 집계해요." />
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {metrics.map(([label, value, sub]) => <div className="rounded-lg bg-brand-50 p-4" key={label}>
          <p className="text-label font-bold text-ink-2">{label}</p>
          <p className="my-1 text-title-2 text-brand-600">{value}</p>
          <p className={note}>{sub}</p>
        </div>)}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><p className="text-label font-bold">반복 노출률　{percent(stats.repeatRate)}</p>
          <p className={note}>같은 브라우저에 같은 게임이 두 번째부터 보인 횟수 {count(stats.repeats)}회 ÷ 전체 노출</p></div>
        <div><p className="text-label font-bold">추천된 테스트 비율　{percent(ratio(stats.coverage, data.games.length))}</p>
          <p className={note}>현재 공개 테스트 {count(data.games.length)}개 중 {count(stats.coverage)}개 노출</p></div>
      </div>
      {report.cards.length ? <Table title="추천 경로별 전환">
        <thead><tr><th>출발 → 추천 테스트</th><th>위치</th><th>노출</th><th>클릭</th><th>클릭률</th><th>시작</th><th>완료</th></tr></thead>
        <tbody>{report.cards.slice(0, expanded ? undefined : 10).map(c => <tr key={[c.source,c.target,c.placement].join("/")}>
          <th scope="row">{names.get(c.source) ?? c.source} → {names.get(c.target) ?? c.target}</th>
          <td>{c.placement === "RESULT" ? "결과" : "상세"}</td><td>{count(c.impressions)}</td>
          <td>{count(c.clicks)}</td><td className="font-bold text-brand-600">{percent(ratio(c.clicks,c.impressions))}</td>
          <td>{count(c.starts)}</td><td>{count(c.finishes)}</td>
        </tr>)}</tbody>
      </Table> : <Empty>선택한 기간에 추천 카드 노출이 없어요.</Empty>}
      {report.cards.length > 10 && <button className={link} onClick={() => setExpanded(!expanded)}>{expanded ? "접기" : "추천 경로 전체 보기"}</button>}
    </Card>
    <Card>
      <Heading title="전체 연속 플레이" sub="추천 외 이동도 포함해요. 같은 세션에서 완료 후 30분 안에 바로 시작한 다른 테스트를 집계해요." />
      <div className="flex flex-wrap gap-5 text-body-s">
        <span>연속 플레이율 <b className="text-brand-600">{percent(stats.continuationRate)}</b> ({count(stats.continued)} / {count(stats.completions)}회 완료)</span>
        <span>플레이한 사람당 평균 <b>{stats.playsPerPlayer?.toFixed(2) ?? "—"}회</b></span>
      </div>
      {stats.paths.length ? <Table title="완료 후 다음 게임 경로">
        <thead><tr><th>완료 테스트</th><th>다음 테스트</th><th>이동 횟수</th><th>세션 수</th></tr></thead>
        <tbody>{stats.paths.slice(0, allPaths ? undefined : 10).map(p => <tr key={p.source+"/"+p.target}>
          <th scope="row">{names.get(p.source) ?? p.source}</th><td>{names.get(p.target!) ?? p.target}</td>
          <td>{count(p.plays)}</td><td>{count(p.sessions)}</td>
        </tr>)}</tbody>
      </Table> : <Empty>완료 후 다른 게임을 시작한 기록이 없어요.</Empty>}
      {stats.paths.length > 10 && <button className={link} onClick={() => setAllPaths(!allPaths)}>{allPaths ? "접기" : "이동 경로 전체 보기"}</button>}
    </Card>
  </>;
}
