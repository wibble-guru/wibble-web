import { useEffect, useState } from "react";
import { loadYearAccuracy } from "@/app/admin/(panel)/dashboard/actions";
import { Card, Heading, link, note } from "./Shared";
import topics from "./year-topics.json";

type Accuracy = Awaited<ReturnType<typeof loadYearAccuracy>>;
const rate = (n: number, total: number) => total ? (100*n/total).toFixed(1)+"%" : "—";
const metrics = (s: Accuracy["total"]) => [
  s.samples.toLocaleString("ko-KR")+"건", rate(s.exact,s.samples), rate(s.one,s.samples),
  rate(s.three,s.samples), s.samples ? (s.error/s.samples).toFixed(2)+"년" : "—",
];
const labels = ["응답 수", "정확히 일치", "±1년 이내", "±3년 이내", "평균 절대 오차"];
const table = "w-full whitespace-nowrap text-right text-sm tabular-nums [&_th]:bg-brand-50 [&_th]:p-3 [&_td]:p-3 [&_tr]:border-b [&_tr]:border-line [&_tr>*:first-child]:text-left";

export function YearAccuracy() {
  const [data, setData] = useState<Accuracy | null>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    loadYearAccuracy().then(
      result => { if (active) setData(result); },
      () => { if (active) setData(null); },
    );
    return () => { active = false; };
  }, [attempt]);

  return <Card>
    <Heading title="출생연도 추정 정확도" sub="조회 기간과 관계없이 실제 출생연도를 확인한 응답을 누적 집계해요." />
    {data === undefined ? <p role="status" className={note}>정확도를 불러오는 중…</p> :
      data === null ? <button type="button" className={link} onClick={() => {
        setData(undefined);
        setAttempt(n => n + 1);
      }}>정확도를 불러오지 못했어요. 다시 시도</button> : <Summary {...data} />}
  </Card>;
}

function Summary({ total, years, questions }: Accuracy) {
  const rows = Object.entries(topics).map(([id,title]) => ({
    id,title, stats:questions.find(q=>q.id===id),
  })).sort((a,b)=>(b.stats?.separation??-1)-(a.stats?.separation??-1)
    || (b.stats?.samples??0)-(a.stats?.samples??0));
  const values = metrics(total);
  return <>
    <dl className="grid grid-cols-2 gap-4 md:grid-cols-5">{labels.map((label,i)=>
      <div key={label}>
        <dt className="text-sm text-ink-3">{label}</dt>
        <dd className="mt-1 text-lg font-bold sm:text-2xl tabular-nums">{values[i]}</dd>
      </div>)}</dl>
    <details className="min-w-0 border-t border-line pt-3">
      <summary className="cursor-pointer text-label-l font-bold text-ink-2">실제 출생연도별 적중률</summary>
      <p className="my-2 text-sm text-ink-3">응답이 5건 이상인 연도만 표시합니다.</p>
      {years.length ? <div className="overflow-x-auto"><table className={table}>
        <thead><tr><th>출생연도</th>{labels.map(l=><th key={l}>{l}</th>)}</tr></thead>
        <tbody>{years.map(s=><tr key={s.year}><td>{s.year}년</td>
          {metrics(s).map((value,i)=><td key={labels[i]}>{value}</td>)}</tr>)}</tbody>
      </table></div> : <p className="py-6 text-center text-ink-3">아직 표시할 연도가 없습니다.</p>}
    </details>
    <details className="min-w-0 border-t border-line pt-3">
      <summary className="cursor-pointer text-label-l font-bold text-ink-2">문항별 세대 구분력 · {questions.filter(q=>q.groups>=2).length}/{rows.length}개 보정 중</summary>
      <p className="my-2 text-sm leading-6 text-ink-3">출생연도를 3년씩 묶어 문항당 10건 이상 모인 구간이 두 곳 이상이면 비교합니다. 보기별 선택 비율이 모두 같으면 0%, 전혀 겹치지 않으면 100%입니다. 범위 추정과 추측 보류 후 제출한 응답도 포함합니다.</p>
      <div className="overflow-x-auto"><table className={table}>
        <thead><tr><th>문항 소재</th><th>학습 응답</th><th>비교 구간</th><th>평균 구분력</th></tr></thead>
        <tbody>{rows.map(({id,title,stats})=><tr key={id}>
          <td><span className="mr-3 text-ink-3">{id}</span>{title}</td>
          <td>{stats?.samples??0}건</td><td>{stats?.groups??0}개</td>
          <td>{stats?.separation==null ? <span className="text-ink-3">수집 중</span> :
            <span className="font-bold text-brand-600">{rate(stats.separation,1)}</span>}</td>
        </tr>)}</tbody>
      </table></div>
    </details>
  </>;
}
