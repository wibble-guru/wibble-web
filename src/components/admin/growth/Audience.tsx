import { ArrowRight, CalendarClock, Layers, UserPlus, UserRoundCheck, UsersRound } from "lucide-react";
import { useState } from "react";
import { formatCount as count, kst, percent, ratio, shift, visitorSeries, type Report } from "@/lib/admin/dashboard";
import type { GrowthData } from "@/lib/admin/growth-schema";
import { cx } from "@/lib/format";
import { TrafficSources } from "./TrafficSources";
import { DashboardChart } from "../DashboardChart";
import { Card, Delta, Devices, Empty, Heading, link, Meter, note, Referrals, split, Stats, Table } from "./Shared";

type Props = { data: GrowthData; rows: Report[]; open: (slug: string) => void };
const visitorMetrics = ["visitors", "newVisitors", "returning"] as const;
const names = ["방문자 수", "신규 방문자", "재방문자"];
const ages = [["dau", "DAU", 1], ["wau", "WAU", 7], ["mau", "MAU", 30]] as const;

function Visitors({ data }: Pick<Props, "data">) {
  const [index, setIndex] = useState(0);
  const a = data.audience;
  const p = data.priorAudience;
  const first = data.trackingSince && kst(data.trackingSince).slice(0,10);
  if (!a) return <Card>
    <Heading title="방문자 분석" />
    <Empty>방문자 식별 범위를 벗어난 날짜가 포함됐어요. {data.identityFrom} 이후부터 기간을 지정해 주세요.</Empty>
  </Card>;
  const returning = a.visitors - a.newVisitors;
  return <>
    <Stats selected={index} onSelect={setIndex} items={[
      { label: names[0], value: a.visitors, prior: p?.visitors, icon: UsersRound, sub: "기간 중 중복 제외" },
      { label: names[1], value: a.newVisitors, prior: p?.newVisitors, icon: UserPlus, sub: a.visitors ? "전체의 " + percent(ratio(a.newVisitors, a.visitors)) : "기간 중 첫 방문" },
      { label: names[2], value: returning, prior: p ? p.visitors - p.newVisitors : null, icon: UserRoundCheck, sub: a.visitors ? "전체의 " + percent(ratio(returning, a.visitors)) : "기간 전 방문 이력" },
    ]} />
    <div className={split}>
      <Card>
        <DashboardChart points={visitorSeries(data, visitorMetrics[index])} compare={!!p} label={names[index]} />
        <p className={note}>선택 기간에 처음 온 브라우저는 신규, 그 전에 방문한 기록이 있으면 재방문으로 세요. 그래프에서는 각 날짜를 기준으로 구분해요.</p>
      </Card>
      <Card>
        <Heading title="활성 방문자" sub={data.to.replaceAll("-", ".") + "까지 각 기간에 방문한 브라우저 수"} />
        <div className="flex flex-1 flex-col justify-evenly gap-5">
          {ages.map(([key, label, n]) => <div key={key}>
            <div className="mb-2 flex flex-wrap items-baseline gap-2 text-label text-ink-2">
              <b className="text-ink">{label}</b><span>최근 {n}일</span>
              <span className="ml-auto text-title-3 text-ink">{count(a[key])}</span>
              <Delta value={a[key]} prior={p?.[key]} />
            </div>
            <Meter value={ratio(a[key], a.mau)} />
          </div>)}
        </div>
        <p className={note}>DAU / MAU <b className="text-ink">{percent(ratio(a.dau,a.mau))}</b>
          {(!first || shift(data.to, -29) < first) && " · 수집 시작 후 기록만 포함해요."}</p>
      </Card>
    </div>
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <Heading title="재방문율" sub="선택 기간에 처음 온 방문자가 정확히 해당 날짜에 돌아온 비율이에요." />
        {data.retention && <div className="grid grid-cols-2 gap-3">
          {([["다음 날","D1",data.retention.eligibleD1,data.retention.returnedD1],
            ["7일 뒤","D7",data.retention.eligibleD7,data.retention.returnedD7]] as const).map(([label,d,eligible,returned]) =>
              <div key={d} className="rounded-lg bg-[#f5f9fe] p-4">
                <span className="text-label font-bold text-ink-2">{label} · {d}</span>
                <p className="mt-2 mb-1 text-title-2">{percent(ratio(returned, eligible))}</p>
                <p className={note}>{eligible ? count(returned) + " / " + count(eligible) + "명" : "대상일 대기 중"}</p>
              </div>)}
        </div>}
        <p className={cx(note,"mt-auto flex items-start gap-1.5")}><CalendarClock size={15} className="mt-0.5 shrink-0" />
          재방문할 날짜가 온전히 지난 방문자만 분모에 넣어요. {data.retention?.eligibleD7 === 0 && data.from >= shift(data.today, -7) && "D7은 8일 이상 지난 신규 방문이 필요해요. 30일 범위에서 확인해 보세요."}</p>
      </Card>
      <Card>
        <Heading title="한 번 방문해서 얼마나 플레이할까" sub="30분 동안 활동이 없으면 새 세션으로 구분해요." />
        <dl className="grid grid-cols-2 gap-x-4 gap-y-5">
          {[
            ["전체 세션", count(a.sessions)],
            ["게임 시작 세션", count(a.playingSessions)],
            ["플레이 세션당 게임", a.playingSessions ? (a.sessionGames/a.playingSessions).toFixed(2) + "개" : "—"],
            ["두 게임 이상", percent(ratio(a.multiGameSessions, a.playingSessions))],
          ].map(([label, value]) => <div key={label}><dt className="text-label text-ink-2">{label}</dt>
            <dd className="mt-1 text-title-3">{value}</dd></div>)}
        </dl>
        <p className={cx(note,"mt-auto flex items-start gap-1.5")}><Layers size={15} className="mt-0.5" />
          게임을 시작한 세션 중 {count(a.multiGameSessions)}건이 서로 다른 게임을 시작했어요.</p>
      </Card>
    </div>
  </>;
}

function Paths({ data, rows, open }: Props) {
  const games = new Map(rows.map(r => [r.slug, r.title]));
  const [more, setMore] = useState(false);
  const list = more ? data.paths : data.paths.slice(0,6);
  return <Card>
    <Heading title="다음으로 본 게임" sub="같은 세션에서 연달아 본 두 게임의 상세 화면을 연결해요. 같은 경로는 세션당 한 번만 세요.">
      {data.paths.length > 6 && <button className={link} onClick={() => setMore(!more)}>{more ? "접기" : "전체 " + data.paths.length + "개 보기"}</button>}
    </Heading>
    {list.length ? <Table title="게임 상세 화면 간 이동">
      <thead><tr><th>이전 게임</th><th aria-label="방향" /><th className="text-left">다음 게임</th><th>세션 수</th></tr></thead>
      <tbody>{list.map(r => <tr key={r.source + "/" + r.destination}>
        <th scope="row"><button type="button" className="text-left hover:text-primary" onClick={() => open(r.source)}>{games.get(r.source)}</button></th>
        <td><ArrowRight size={16} className="mx-auto text-ink-3" /></td>
        <td className="text-left"><button type="button" className={link} onClick={() => open(r.destination)}>{games.get(r.destination)}</button></td>
        <td>{count(r.sessions)}</td>
      </tr>)}</tbody>
    </Table> : <Empty>한 세션에서 서로 다른 게임을 열면 이동 경로가 표시돼요.</Empty>}
  </Card>;
}

export function Audience(props: Props) {
  const { data } = props;
  return <>
    <Visitors data={data} />
    <TrafficSources data={data} />
    <Referrals data={data} />
    {data.audience && <Paths {...props} />}
    <Devices rows={data.funnels} data={data} />
    <p className={note}>방문자는 무작위 브라우저 식별자 기준이에요. 여러 기기를 쓰거나 저장소를 지우면 새 방문자로 집계될 수 있어요. 브라우저 식별자는 90일마다 바뀌어요.</p>
  </>;
}
