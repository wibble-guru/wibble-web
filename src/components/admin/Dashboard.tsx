"use client";

import { CalendarDays, CircleHelp, Download, RefreshCw, X } from "lucide-react";
import { useMemo, useRef, useState, useTransition } from "react";
import { loadDashboard } from "@/app/admin/(panel)/dashboard/actions";
import { gameReports, growthCsv, kst, preset, visitorCsv, type Period } from "@/lib/admin/dashboard";
import type { GrowthData } from "@/lib/admin/growth-schema";
import { cx } from "@/lib/format";
import { Overview } from "./growth/Overview";
import { Content } from "./growth/Content";
import { Audience } from "./growth/Audience";
import { useGameTable } from "./growth/GameTable";
import { control, downloadCsv, note, Segments } from "./growth/Shared";

const tabs = [["overview", "전체 현황"], ["content", "콘텐츠 분석"], ["audience", "사용자 분석"]] as const;
const presets = [["1", "오늘"], ["7", "7일"], ["30", "30일"], ["0", "전체"]] as const;
type Tab = typeof tabs[number][0];
type Range = typeof presets[number][0] | "custom";

function rangeText({ from, to }: Period) {
  const start = from.replaceAll("-", ".");
  if (from === to) return start;
  const end = (from.slice(0,4) === to.slice(0,4) ? to.slice(5) : to).replaceAll("-", ".");
  return start + " – " + end;
}

const dialog = "fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%-32px)] max-w-lg overflow-auto rounded-2xl bg-white p-5 text-ink shadow-xl backdrop:bg-ink/35 sm:p-7";
const close = "grid size-8 shrink-0 place-items-center rounded-full bg-chip text-ink-2 hover:bg-brand-100";

function Guide({ data }: { data: GrowthData }) {
  const ref = useRef<HTMLDialogElement>(null);
  const items = [
    ["집계 시작", kst(data.openedAt) + "부터 기존 집계의 기준값을 뺐어요. 첫날은 일부 시간만 포함하고 조회수 반영에 약 30초가 걸릴 수 있어요."],
    ["조회수 · 시작 수 · 완료 수", "상세 화면을 연 횟수, 게임 안에서 시작한 횟수, 새 결과에 도달한 횟수예요. 한 방문에서 다시 도전한 판도 각각 세요."],
    ["공유 수", "기기 공유 성공 응답과 카카오 전송 확인만 세요. 복사와 취소는 제외해요. 기기 응답만으로 상대방의 수신 여부는 알 수 없어요."],
    ["방문 전환", "상세에 들어간 날을 기준으로 게임 준비나 시작 신호를 받은 방문을 한 번씩 세요. 각 단계 비율의 분모는 직전 단계 방문 수예요. 완료한 판에 연결된 공유만 마지막 단계에 포함해요."],
    ["방문자와 세션", "임의의 브라우저 식별자를 쓰고 90일마다 바꿔요. 30분 동안 활동이 없으면 새 세션이에요. 추적을 거부한 브라우저는 제외하고, 방문자와 세션 연결은 최근 180일까지만 제공해요."],
    ["기간 비교", "직전 같은 일수와 비교해요. 오늘이 포함되면 오늘은 현재 시각까지, 직전 날짜는 하루 전체예요. 건수 변화는 %, 비율 차이는 %p로 표시해요. 비교 기간이나 분모가 없으면 —로 표시하거나 변화를 생략해요."],
    ["수집 범위", data.trackingSince ? "방문·단계 분석은 " + kst(data.trackingSince) + "에 첫 기록이 들어왔어요. 수집 대기는 첫 게임 신호를 기다리는 상태예요. 서로 다른 집계 시작 시점과 재도전 때문에 건수와 전환 방문 수가 다를 수 있어요." : "첫 방문이 들어오면 방문·단계 분석을 시작해요."],
  ];
  return <>
    <button type="button" onClick={() => ref.current?.showModal()} className="inline-flex items-center gap-1 text-label text-ink-3 hover:text-brand-600">
      <CircleHelp size={15} /> 집계 기준
    </button>
    <dialog ref={ref} aria-labelledby="growth-guide" className={dialog}>
      <div className="flex items-center justify-between"><h2 id="growth-guide" className="text-title-3">집계 기준 · 한국 시간</h2>
        <button className={close} aria-label="집계 기준 닫기" onClick={() => ref.current?.close()}><X size={18} /></button></div>
      <dl>{items.map(([title, detail]) => <div key={title} className="mt-5">
        <dt className="text-label-l font-bold">{title}</dt><dd className="mt-1 text-body-s text-ink-2">{detail}</dd>
      </div>)}</dl>
    </dialog>
  </>;
}

export function Dashboard({ data: initial }: { data: GrowthData }) {
  const [data, setData] = useState(initial);
  const [tab, setTab] = useState<Tab>("overview");
  const [slug, setSlug] = useState("");
  const [range, setRange] = useState<Range>("7");
  const [custom, setCustom] = useState<Period>({ from: initial.from, to: initial.to });
  const [pending, transition] = useTransition();
  const [error, setError] = useState(false);
  const dates = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const rows = useMemo(() => gameReports(data), [data]);
  const overview = useGameTable(rows);
  const content = useGameTable(rows);
  const game = rows.find(row => row.slug === slug);
  const exported = tab === "overview" ? overview.sorted : game ? [game] : content.sorted;
  const audience = tab === "audience";
  const first = kst(data.openedAt).slice(0,10);
  const updated = kst(data.measuredAt);

  function download() {
    const name = audience ? "visitors" : game?.slug ?? "games";
    downloadCsv(audience ? visitorCsv(data) : growthCsv(exported, data), name + "-" + data.from + "-" + data.to);
  }

  function update(next: Range, period?: Period) {
    const today = kst(new Date().toISOString()).slice(0,10);
    const requested = period ?? (next === "custom" ? { from: data.from, to: data.to } : preset(today, first, Number(next)));
    setError(false);
    transition(async () => {
      try {
        const result = await loadDashboard(requested);
        setRange(next);
        setData(result);
      } catch {
        setError(true);
      }
    });
  }
  function navigate(next: Tab, game = "") {
    setTab(next);
    setSlug(game);
    heading.current?.scrollIntoView({ block: "start" });
    heading.current?.focus({ preventScroll: true });
  }
  const open = (game: string) => navigate("content", game);

  return <div className="flex min-w-0 flex-col gap-5 tabular-nums">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <div className="flex items-center gap-3">
          <h1 ref={heading} tabIndex={-1} className="scroll-mt-36 text-title-2 outline-none md:scroll-mt-24 md:text-title-1">대시보드</h1>
          <Guide data={data} />
        </div>
        <p className={cx(note, "mt-1 flex items-center gap-1.5")} role="status">
          <span className={cx("size-1.5 rounded-full", pending ? "animate-pulse bg-primary" : "bg-[#17a17e]")} />
          {pending ? "최신 데이터를 불러오는 중" : updated.slice(5,16).replace("-", ".") + " 기준 · 한국 시간" + (data.priorFrom && data.to === data.today ? " · 오늘은 현재까지 집계" : "")}
          <button aria-label="대시보드 새로고침" type="button" className="grid size-6 place-items-center hover:text-primary"
            onClick={() => update(range)} disabled={pending}><RefreshCw size={14} className={pending ? "animate-spin" : ""} /></button>
        </p>
      </div>
      <fieldset disabled={pending} className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] flex-wrap items-center gap-2 disabled:opacity-70 max-sm:w-full sm:flex">
        <Segments<Range> label="조회 기간" items={presets} selected={range} change={r => update(r)} />
        <button type="button" className={cx(control, range === "custom" && "border-primary text-brand-600")}
          onClick={() => { setCustom({ from: data.from, to: data.to }); dates.current?.showModal(); }}>
          <CalendarDays size={16} />{rangeText(data)}<span className="sr-only"> 기간 직접 지정</span>
        </button>
        <button type="button" className={control} onClick={download} disabled={audience ? !data.audience : !exported.length}
          title={audience ? "일별 방문자 다운로드" : "현재 게임 지표 다운로드"}>
          <Download size={16} /> CSV</button>
      </fieldset>
    </div>
    <dialog ref={dates} className={dialog} aria-labelledby="growth-range">
      <form onSubmit={e => { e.preventDefault(); dates.current?.close(); update("custom",custom); }}>
        <div className="flex items-center justify-between gap-4"><h2 className="text-title-3" id="growth-range">기간 직접 지정</h2>
          <button className={close} type="button" aria-label="기간 설정 닫기" onClick={() => dates.current?.close()}><X size={18} /></button></div>
        <p className={cx(note,"mt-2")}>{kst(data.openedAt)}부터 오늘까지 조회할 수 있어요.</p>
        <div className="my-5 grid gap-3 sm:grid-cols-2">
          {(["from","to"] as const).map(k => <label key={k} className="flex flex-col gap-2 text-label font-bold">
            {k === "from" ? "시작일" : "종료일"}
            <input type="date" required className={control} value={custom[k]} min={first} max={data.today}
              onChange={e => setCustom({ ...custom, [k]: e.target.value })} />
          </label>)}
        </div>
        {custom.from > custom.to && <p role="alert" className="mb-3 text-label text-blood">종료일을 시작일 이후로 선택해 주세요.</p>}
        <button className="h-11 w-full rounded-md bg-primary text-label-l font-bold text-white disabled:opacity-50"
          disabled={!custom.from || !custom.to || custom.from > custom.to} type="submit">적용</button>
      </form>
    </dialog>
    {error && <p role="alert" className="rounded-lg bg-warn-bg px-4 py-3 text-body-s text-warn-fg">데이터를 갱신하지 못했어요. 기존 기간을 유지하고 있어요. 새로고침으로 다시 시도해 주세요.</p>}
    <nav className="-mt-1 flex gap-5 border-b border-[#d6e3f2] sm:gap-8" aria-label="대시보드 분석">
      {tabs.map(([key,label]) => <button key={key} type="button" aria-current={tab === key ? "page" : undefined}
        className={cx("-mb-px border-b-[3px] pb-3 text-label-l font-bold sm:text-subtitle-s",
          tab === key ? "border-primary text-brand-600" : "border-transparent text-ink-3 hover:text-ink")}
        onClick={() => navigate(key)}>{label}</button>)}
    </nav>
    <div aria-busy={pending} className="flex min-w-0 flex-col gap-4">
      {tab === "overview" && <Overview table={overview} data={data} rows={rows} open={open} />}
      {tab === "content" && <Content table={content} data={data} rows={rows} slug={slug} open={open} />}
      {tab === "audience" && <Audience data={data} rows={rows} open={open} />}
    </div>
    <footer className={cx(note,"flex flex-wrap justify-between gap-2 pb-3")}>
      <span>집계 시작 {kst(data.openedAt)} · KST</span>
      {data.priorFrom && data.priorTo ? <span>직전 기간 {rangeText({ from: data.priorFrom, to: data.priorTo })}</span>
        : <span>같은 길이의 직전 기간이 쌓이면 증감을 표시해요.</span>}
    </footer>
  </div>;
}
