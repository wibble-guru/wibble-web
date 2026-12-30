import { Download } from "lucide-react";
import { formatCount as count, percent, trafficCsv, trafficReport } from "@/lib/admin/dashboard";
import type { GrowthData } from "@/lib/admin/growth-schema";
import { Card, downloadCsv, Empty, Heading, link, Meter, note, Table } from "./Shared";

const steps = [
  ["시작", "started", "startRate", "시작률"],
  ["완료", "finished", "completionRate", "완료율"],
  ["공유", "shared", "shareRate", "공유율"],
] as const;

export function TrafficSources({ data }: { data: GrowthData }) {
  const { rows, external, unknown } = trafficReport(data);
  const expired = data.from < data.identityFrom;
  return <Card>
    <Heading title="외부 유입 경로" sub="세션이 시작될 때 브라우저가 알려준 이전 사이트로 구분해요. 위블 공유 링크로 시작한 세션은 제외해요.">
      {!expired && rows.length > 0 && <button type="button" className={link}
        onClick={() => downloadCsv(trafficCsv(data), "sources-" + data.from + "-" + data.to)}>
        <Download size={15} /> 경로별 CSV
      </button>}
    </Heading>
    {expired ? <Empty>{data.identityFrom} 이후부터 기간을 지정해 주세요. 유입 경로는 최근 180일 동안 확인할 수 있어요.</Empty>
      : !rows.length ? <Empty>선택한 기간에 출처를 기록한 세션이 없어요. 수집을 시작하기 전 방문은 제외해요.</Empty>
      : <>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1 rounded-lg bg-[#f5f9fe] px-4 py-3 text-label text-ink-2">
          <span>외부 유입 <b className="ml-1 text-subtitle text-brand-600">{count(external)}</b> 세션</span>
          <span>직접 접속·출처 불명 <b className="ml-1 text-subtitle text-ink">{count(unknown)}</b> 세션</span>
        </div>
        <p className={note}>순방문자와 플레이한 사람은 선택한 기간에 경로별로 같은 브라우저를 한 명으로 세요. 게임을 한 번이라도 시작하면 플레이한 사람에 포함돼요. 여러 경로로 방문하면 각 경로에 한 번씩 집계돼요.</p>
        <div className="hidden md:block">
          <Table title="출처별 순방문자와 세션 및 플레이한 사람 수" sticky>
            <thead><tr><th>출처</th><th>순방문자 수</th><th>세션 수</th><th>플레이한 사람 수</th><th>세션 비중</th>
              {steps.map(([label, , , rateLabel]) => <th key={label}>{label} 세션 · {rateLabel}</th>)}
            </tr></thead>
            <tbody>{rows.map(r => <tr key={r.source}>
              <th scope="row">{r.label}</th>
              <td className="font-bold">{count(r.visitors)}</td>
              <td className="font-bold">{count(r.sessions)}</td>
              <td className="font-bold text-brand-600">{count(r.playingVisitors)}</td>
              <td><div className="flex items-center justify-end gap-3">
                <div className="w-20 lg:w-32"><Meter value={r.portion} color={r.source === "UNKNOWN" ? "#98adc3" : undefined} /></div>
                <span className="min-w-14">{percent(r.portion)}</span>
              </div></td>
              {steps.map(([label, n, rate]) => <td key={label}>{count(r[n])}
                <span className="ml-2 inline-block min-w-14 text-ink-2">{percent(r[rate])}</span>
              </td>)}
            </tr>)}</tbody>
          </Table>
        </div>
        <ul className="divide-y divide-line md:hidden">{rows.map(r => <li key={r.source} className="py-4 first:pt-0 last:pb-0">
          <div className="mb-2 flex flex-wrap justify-between gap-1 text-label">
            <b>{r.label}</b><span>세션 비중 {percent(r.portion)}</span>
          </div>
          <Meter value={r.portion} color={r.source === "UNKNOWN" ? "#98adc3" : undefined} />
          <dl className="mt-3 grid grid-cols-3 gap-2">
            <div><dt className={note}>순방문자 수</dt><dd className="font-bold">{count(r.visitors)}</dd></div>
            <div><dt className={note}>세션 수</dt><dd className="font-bold">{count(r.sessions)}</dd></div>
            <div><dt className={note}>플레이 인원</dt><dd className="font-bold text-brand-600">{count(r.playingVisitors)}</dd></div>
            {steps.map(([label, n, rate]) => <div key={label}>
              <dt className={note}>{label} 세션 {count(r[n])}</dt><dd className="text-label font-bold">{percent(r[rate])}</dd>
            </div>)}
          </dl>
        </li>)}</ul>
        <p className={note}>비중은 위 두 그룹의 합계 기준이에요. 시작률은 유입 세션 중, 완료율은 시작한 세션 중, 공유율은 완료한 세션 중 해당 단계에 도달한 비율이에요. 출처를 전하지 않는 앱에서 온 방문은 직접 접속과 함께 표시해요.</p>
      </>}
  </Card>;
}
