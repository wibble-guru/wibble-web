import { ArrowLeft, ChevronDown, Download } from "lucide-react";
import { YearAccuracy } from "./YearAccuracy";
import { useState } from "react";
import {
  choiceLabel, duration, formatCount as count, kst, labels, metrics, percent, ratio, series, stepCsv, stepSummary,
  type Metric, type Report,
} from "@/lib/admin/dashboard";
import type { GrowthData } from "@/lib/admin/growth-schema";
import { cx } from "@/lib/format";
import { DashboardChart } from "../DashboardChart";
import { explanations } from "./Overview";
import {
  Card, Connection, control, Conversion, Cover, Devices, downloadCsv, Empty, Heading, link, Meter, note, Referrals,
  split, Stats, Table,
} from "./Shared";

type Props = { data: GrowthData; game: Report };

function Launch({ game, data }: Props) {
  const info = game.info;
  if (!info?.publishedAt) return <span className={note}>공개일 정보 없음</span>;
  const published = kst(info.publishedAt);
  const elapsed = Date.parse(data.measuredAt) - Date.parse(published.replace(" ", "T") + "+09:00");
  const full = data.trackingSince && kst(data.trackingSince) <= published;
  return <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-label text-ink-2">
    <span>{published.slice(0,10).replaceAll("-", ".")} 공개</span>
    {full ? <>
      <span>첫 24시간 <b>{count(info.firstDay)}회</b>{elapsed < 86_400_000 && " · 집계 중"}</span>
      <span>첫 7일 <b>{count(info.firstWeek)}회</b>{elapsed < 604_800_000 && " · 집계 중"}</span>
    </> : <span className={note}>방문 수집 전 공개 · 첫 24시간과 7일 조회수 비교 제외</span>}
  </div>;
}

function stageLabel(slug: string, n: number) {
  if (slug === "first-bite-exam") {
    const subject = Math.min(3, Math.floor((n - 1) / 3));
    return ["비율 감각", "한계 감각", "순발력", "박자 감각"][subject] + " " + (n - subject * 3) + "라운드";
  }
  if (slug === "jeju-exam" || slug === "satoori-exam" || slug === "meme-second-half-2026" || slug === "fortune-cookie" || slug === "life-shop" || slug === "love-gem" || slug === "year-guess") return n + "번 문항";
  if (slug === "protocol-zero") return n + "라운드";
  if (slug === "constellation-post-office") return ["주제 선택", "별 선택"][n-1] ?? n + "단계";
  if (slug === "new-year-2027") return ["소원패 선택", "복주머니 선택", "매듭 풀기"][n-1] ?? n + "단계";
  if (slug === "velvet-tarot") return ["주제 선택", "질문 선택", "카드 섞기", "카드 뽑기"][n-1] ?? n + "단계";
  return n + "단계";
}

function Steps({ game, data }: Props) {
  const steps = stepSummary(data.steps.filter(s => s.slug === game.slug));
  const graded = steps.some(s => s.graded > 0);
  const peak = steps.reduce((n,s) => Math.max(n, s.unfinished), 0);
  const [selected, setSelected] = useState<number>();
  const step = steps.find(s => s.step === selected) ?? steps.find(s => s.unfinished === peak);
  const options = step ? Array.from(step.options).sort(([a],[b]) => a-b) : [];
  return <Card>
    <Heading title="단계별 진행" sub="단계를 선택하면 첫 선택 분포를 볼 수 있어요. 미완료는 끝나지 않은 판의 마지막 도달 단계로, 진행 중인 판도 포함해요.">
      {steps.length > 0 && <button className={control} type="button"
        onClick={() => downloadCsv(stepCsv(game,data,steps), game.slug + "-steps-" + data.from + "-" + data.to)}>
        <Download size={15} /> 단계 CSV</button>}
    </Heading>
    {step ? <>
      <Table title="단계별 도달과 첫 응답, 미완료 비율" sticky>
        <thead><tr>
          <th>단계</th><th>도달</th><th>첫 응답</th>{graded && <th>정답률</th>}<th>평균 응답 시간</th><th>미완료</th><th>도달 대비 미완료</th>
        </tr></thead>
        <tbody>{steps.map(s => <tr key={s.step}>
          <th scope="row"><button type="button" aria-pressed={step === s}
            className={cx("rounded-sm px-2 py-1", step === s ? "bg-brand-50 text-brand-600" : "text-ink-2")}
            onClick={() => setSelected(s.step)}>{stageLabel(game.slug,s.step)}<ChevronDown size={14} /></button></th>
          <td>{count(s.reached)}</td><td>{count(s.answered)}</td>
          {graded && <td title={count(s.right) + " / " + count(s.graded) + "건"}>{percent(ratio(s.right, s.graded))}</td>}
          <td>{duration(ratio(s.elapsedMs,s.timed))}</td>
          <td className={s.unfinished === peak && peak ? "font-bold text-[#b75928]" : ""}>{count(s.unfinished)}</td>
          <td><div className="flex items-center justify-end gap-3">
            <div className="w-20"><Meter color="#df874c" value={ratio(s.unfinished, s.reached)} /></div>
            <span className="w-14">{percent(ratio(s.unfinished,s.reached))}</span></div></td>
        </tr>)}</tbody>
      </Table>
      <div className="rounded-lg bg-[#f6f9fd] p-4" aria-live="polite">
        <h3 className="mb-3 text-label-l font-bold">{stageLabel(game.slug, step.step)} · {game.slug === "first-bite-exam" ? "점수 분포" : "첫 선택 분포"}</h3>
        {options.length ? <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
          {options.map(([n, amount]) => <div key={n}>
            <div className="mb-1 flex items-center justify-between gap-2 text-label text-ink-2">
              <span>{choiceLabel(game.slug,n)}</span><b>{count(amount)}건 · {percent(ratio(amount,step.answered))}</b>
            </div>
            <Meter value={ratio(amount,step.answered)} />
          </div>)}
        </div> : <p className={note}>이 단계에 기록된 선택 번호가 없어요. 직접 쓴 답변은 수집하지 않아요.</p>}
      </div>
      <p className={note}>같은 판에서 이전 단계로 돌아가도 첫 응답만 반영해요. {game.slug === "12-minute-confession" ?
        "분기마다 질문이 다를 수 있어요. 표시 순서로 묶고 슬라이더는 5개 구간으로 나눠요." :
        game.slug === "protocol-zero" ? "여러 개를 고른 경우 조합별로 표시해요." : "단계 도달부터 첫 응답까지의 시간을 비교해 보세요."}</p>
    </> : <Empty>단계 기록이 들어오면 도달 수와 응답 시간, 미완료가 집중된 지점을 확인할 수 있어요.</Empty>}
  </Card>;
}

function Results({ game, data }: Props) {
  const rows = data.results.filter(r => r.slug === game.slug);
  return <Card>
    <Heading title="결과별 공유" sub="같은 결과를 여러 번 공유해도 한 판으로 세요." />
    {rows.length ? <Table title="게임 결과별 완료 판 수와 공유율">
      <thead><tr><th>결과 유형</th><th>완료한 판</th><th>결과 비중</th><th>공유한 판</th><th>공유율</th></tr></thead>
      <tbody>{rows.map((r,i) => <tr key={i}>
        <th scope="row"><span className="block max-w-72 wrap-anywhere whitespace-normal">{r.resultCode || "유형 미기록"}</span></th>
        <td>{count(r.completed)}</td><td>{percent(ratio(r.completed, game.funnel.completedPlays))}</td>
        <td>{count(r.shared)}</td><td className="font-bold text-brand-600">{percent(ratio(r.shared, r.completed))}</td>
      </tr>)}</tbody>
    </Table> : <Empty>완료한 판이 생기면 결과 유형별 비중과 공유율을 표시해요.</Empty>}
  </Card>;
}

export function Detail({ data, game, rows, open }: Props & { rows: Report[]; open: (slug: string) => void }) {
  const [metric, setMetric] = useState<Metric>("views");
  const f = game.funnel;
  return <>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <button type="button" className={link} onClick={() => open("")}><ArrowLeft size={16} /> 콘텐츠 목록</button>
      <select aria-label="분석할 게임" className={cx(control, "max-w-full")} value={game.slug} onChange={e => open(e.target.value)}>
        {rows.map(r => <option key={r.slug} value={r.slug}>{r.title}</option>)}
      </select>
    </div>
    <div className="flex items-center gap-4">
      <Cover key={game.slug} game={game} large />
      <div className="flex flex-col items-start gap-1.5">
        <div className="flex flex-wrap items-center gap-2"><h2 className="text-title-3">{game.title}</h2><Connection game={game} /></div>
        <Launch game={game} data={data} />
      </div>
    </div>
    {game.pending && <p className="rounded-lg bg-warn-bg p-4 text-body-s text-warn-fg">
      기존 호스팅에서 게임 연동을 기다리고 있어요. 배포 후 첫 신호가 들어오면 자동으로 전환 분석이 시작돼요. 그 전의 조회수도 유지돼요.</p>}
    {game.slug === "year-guess" && <YearAccuracy key={data.measuredAt} />}
    <Stats items={metrics.map(m => ({ label: labels[m], value: game.totals[m], prior: game.prior?.[m] }))}
      selected={metrics.indexOf(metric)} onSelect={i => setMetric(metrics[i])} />
    <div className={split}>
      <Card>
        <DashboardChart points={series(game,data,metric)} compare={!!data.priorFrom} label={labels[metric]} />
        <p className={cx(note,"mt-auto")}>{explanations[metric]}</p>
      </Card>
      <Conversion value={f} prior={game.priorFunnel} />
    </div>
    {f.plays > 0 && <div className="flex flex-wrap gap-x-7 gap-y-3 rounded-lg border border-line bg-surface px-5 py-4 text-label text-ink-2">
      <span>연동 방문에서 시작한 판 <b>{count(f.plays)}</b></span>
      <span>추가 도전 <b>{count(f.plays - f.started)}</b></span>
      <span>판별 완료율 <b>{percent(ratio(f.completedPlays,f.plays))}</b></span>
      <span>평균 완료 시간 <b>{duration(f.average)}</b> · {count(f.timedPlays)}판</span>
    </div>}
    {!game.pending && <><Steps game={game} data={data} /><Results game={game} data={data} /></>}
    <Referrals data={data} slug={game.slug} />
    <Devices data={data} rows={game.rows} />
  </>;
}
