import { Suspense } from "react";
import { getYearAccuracy } from "@/lib/admin/api";
import { requireAdmin } from "@/lib/admin/session";
import topics from "./topics.json";

export const metadata = { title: "출생연도 추정 정확도" };
const rate = (n: number, total: number) => total ? (100*n/total).toFixed(1)+"%" : "—";
const metrics = (s: Awaited<ReturnType<typeof getYearAccuracy>>["total"]) => [
  s.samples.toLocaleString("ko-KR")+"건", rate(s.exact,s.samples), rate(s.one,s.samples),
  rate(s.three,s.samples), s.samples ? (s.error/s.samples).toFixed(2)+"년" : "—",
];
const labels = ["응답 수", "정확히 일치", "±1년 이내", "±3년 이내", "평균 절대 오차"];
const table = "w-full whitespace-nowrap text-right text-sm tabular-nums [&_th]:bg-brand-50 [&_th]:p-3 [&_td]:p-3 [&_tr]:border-b [&_tr]:border-line [&_tr>*:first-child]:text-left";

export default function AccuracyPage() {
  return <Suspense fallback={<p role="status">정확도를 불러오는 중…</p>}><Content /></Suspense>;
}

async function Content() {
  await requireAdmin();
  const {total,years,questions} = await getYearAccuracy();
  const rows = Object.entries(topics).map(([id,title]) => ({
    id,title, stats:questions.find(q=>q.id===id),
  })).sort((a,b)=>(b.stats?.separation??-1)-(a.stats?.separation??-1)
    || (b.stats?.samples??0)-(a.stats?.samples??0));
  const values = metrics(total);
  return <>
    <header>
      <p className="text-label font-bold text-brand-600">너 몇 년생인지 알겠다!</p>
      <h1 className="mt-1 text-2xl font-bold">출생연도 추정 정확도</h1>
      <p className="mt-2 text-sm text-ink-3">한 해를 추정하고 사용자가 실제 연도를 확인한 판의 누적 통계입니다. 자발적 응답으로 전체 이용자와 차이가 있을 수 있습니다.</p>
    </header>
    <dl className="grid grid-cols-2 gap-3 md:grid-cols-5">{labels.map((label,i)=>
      <div key={label} className="rounded-xl border border-line bg-surface p-4">
        <dt className="text-sm text-ink-3">{label}</dt>
        <dd className="mt-2 text-2xl font-bold tabular-nums">{values[i]}</dd>
      </div>)}</dl>
    <section className="rounded-xl border border-line bg-surface p-4">
      <h2 className="text-lg font-bold">실제 출생연도별 적중률</h2>
      <p className="my-2 text-sm text-ink-3">응답이 5건 이상인 연도만 표시합니다.</p>
      {years.length ? <div className="overflow-x-auto"><table className={table}>
        <thead><tr><th>출생연도</th>{labels.map(l=><th key={l}>{l}</th>)}</tr></thead>
        <tbody>{years.map(s=><tr key={s.year}><td>{s.year}년</td>
          {metrics(s).map((value,i)=><td key={labels[i]}>{value}</td>)}</tr>)}</tbody>
      </table></div> : <p className="py-6 text-center text-ink-3">아직 표시할 연도가 없습니다.</p>}
    </section>
    <section className="rounded-xl border border-line bg-surface p-4">
      <h2 className="text-lg font-bold">문항별 세대 구분력 · {questions.filter(q=>q.groups>=2).length}/60개 보정 중</h2>
      <p className="my-2 text-sm leading-6 text-ink-3">출생연도를 3년씩 묶어 문항당 20건 이상 모인 구간끼리 비교합니다. 보기별 선택 비율이 모두 같으면 0%, 전혀 겹치지 않으면 100%입니다. 범위 추정과 추측 보류 후 제출한 응답도 포함합니다.</p>
      <div className="overflow-x-auto"><table className={table}>
        <thead><tr><th>문항 소재</th><th>학습 응답</th><th>비교 구간</th><th>평균 구분력</th></tr></thead>
        <tbody>{rows.map(({id,title,stats})=><tr key={id}>
          <td><span className="mr-3 text-ink-3">{id}</span>{title}</td>
          <td>{stats?.samples??0}건</td><td>{stats?.groups??0}개</td>
          <td>{stats?.separation==null ? <span className="text-ink-3">수집 중</span> :
            <span className="font-bold text-brand-600">{rate(stats.separation,1)}</span>}</td>
        </tr>)}</tbody>
      </table></div>
    </section>
  </>;
}
