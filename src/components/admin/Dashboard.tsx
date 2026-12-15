"use client";

import { CalendarDays, Download } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";
import {
  exportCsv, formatCount, labels, metrics, ranking, series, shift,
  type DashboardData, type Game, type Metric, type Period,
} from "@/lib/admin/dashboard";
import { cx } from "@/lib/format";
import { adminArtworkPreview } from "@/lib/test-artwork";
import widths from "@/lib/bundled-widths.json";
import { DashboardChart } from "./DashboardChart";

const explanation = {
  views: "게임 상세 화면을 연 횟수입니다.",
  starts: "게임 안에서 시작하거나 다시 시작한 횟수입니다.",
  completions: "새 결과 화면에 도달한 횟수입니다. 결과 다시 보기는 제외합니다.",
  shares: "기기 공유 성공 응답과 카카오 전송 확인 건수입니다. 링크 복사와 취소는 제외합니다.",
};

function Cover({ game, large = false }: { game: Game; large?: boolean }) {
  const [failed, setFailed] = useState(false);
  const path = `/artwork/${game.slug}/poster.webp`;
  const src = adminArtworkPreview(game.image, game.slug, "card")
    ?? (game.image?.startsWith("https://") ? game.image : null)
    ?? (Object.hasOwn(widths, path) ? path.replace(".webp", "-320.webp") : null);
  const style = cx("shrink-0 rounded-lg bg-chip object-cover", large ? "size-16 sm:size-20" : "size-12 sm:size-14");
  return src && !failed
    ? <Image unoptimized width={80} height={80} className={style} src={src} alt="" onError={() => setFailed(true)} />
    : <span className={cx(style, "grid place-items-center text-subtitle text-ink-2")}>{game.title.slice(0, 1)}</span>;
}

function download(rows: ReturnType<typeof ranking>, period: Period) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([exportCsv(rows, period)], { type: "text/csv;charset=utf-8" }));
  link.download = `wibble-${period.from}-${period.to}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

const control = "inline-flex h-10 items-center justify-center gap-2 rounded-md border border-line bg-surface px-3 text-label hover:border-brand-300";

export function Dashboard({ data: { today, games } }: { data: DashboardData }) {
  const detail = useRef<HTMLElement>(null);
  const [range, setRange] = useState(7);
  const [custom, setCustom] = useState({ from: shift(today, -6), to: today });
  const [metric, setMetric] = useState<Metric>("shares");
  const [slug, setSlug] = useState("");
  const first = games.reduce((day, g) => g.days[0]?.date < day ? g.days[0].date : day, today);
  const period = range === -1 ? custom : { from: range ? shift(today, 1 - range) : first, to: today };
  const sameYear = period.from.slice(0, 4) === period.to.slice(0, 4);
  const rows = ranking(games, period, metric);
  const game = rows.find(row => row.slug === slug) ?? rows[0];
  const total = rows.reduce<number | null>((sum, r) =>
    r.totals[metric] === null ? sum : (sum ?? 0) + r.totals[metric], null);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-title-1">대시보드</h1>
          <p className="mt-1 text-body-s text-ink-3">{labels[metric]} 순위와 게임별 상세 추이</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 max-sm:w-full">
          <div className="flex rounded-md border border-line bg-surface max-sm:w-full">
            {[1, 7, 30, 0].map(n => (
              <button key={n} aria-pressed={range === n} onClick={() => setRange(n)}
                className={cx("h-10 flex-1 whitespace-nowrap rounded-md px-4 text-label",
                  range === n ? "bg-primary font-bold text-white" : "hover:bg-brand-50")}>
                {n === 1 ? "오늘" : n === 0 ? "전체" : n + "일"}
              </button>
            ))}
          </div>
          <details key={range + period.from + period.to} className="relative max-sm:flex-1">
            <summary className={cx(control, "w-full cursor-pointer list-none [&::-webkit-details-marker]:hidden")}>
              <CalendarDays size={17} />{period.from.replaceAll("-", ".")} – {period.to.slice(sameYear ? 5 : 0).replaceAll("-", ".")}
            </summary>
            <form className="absolute left-0 z-10 mt-2 grid gap-3 rounded-lg border border-line bg-surface p-4 text-label shadow-md"
              onSubmit={e => {
                e.preventDefault();
                const form = new FormData(e.currentTarget);
                setCustom({ from: String(form.get("from")), to: String(form.get("to")) });
                setRange(-1);
                e.currentTarget.closest("details")!.open = false;
              }}>
              <label>시작일<input type="date" name="from" required min={first < shift(today,-365) ? first : shift(today,-365)} max={today}
                defaultValue={period.from} className="ml-3" onChange={e => {
                  const end = e.currentTarget.form!.elements.namedItem("to") as HTMLInputElement;
                  end.min = e.target.value;
                }} /></label>
              <label>종료일<input type="date" name="to" required min={period.from} max={today}
                defaultValue={period.to} className="ml-3" /></label>
              <button className="rounded-md bg-primary py-2 font-bold text-white">적용</button>
            </form>
          </details>
          <button className={control} onClick={() => download(rows, period)} disabled={!rows.length}>
            <Download size={17} /> CSV
          </button>
        </div>
      </div>
      {!game ? <p className="py-20 text-center text-ink-3">공개된 게임이 없어요.</p> : (
        <div className="grid items-start gap-5 tabular-nums lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <section className="rounded-xl border border-line bg-surface p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-title-3">게임별 순위</h2>
              <select aria-label="순위 기준" className={control} value={metric}
                onChange={e => { setMetric(e.target.value as Metric); setSlug(""); }}>
                {metrics.map(m => <option key={m} value={m}>{labels[m]}순</option>)}
              </select>
            </div>
            <ol className="divide-y divide-line">
              {rows.map((r,i) => (
                <li key={r.slug}>
                  <button onClick={() => {
                    setSlug(r.slug);
                    if (window.matchMedia("(max-width: 1023px)").matches) {
                      detail.current?.scrollIntoView({ block: "start" });
                    }
                  }} aria-pressed={game.slug === r.slug}
                    className={cx("flex w-full items-center gap-3 rounded-md border-l-4 px-2 py-3 text-left sm:pr-4",
                      game.slug === r.slug ? "border-primary bg-brand-50" : "border-transparent hover:bg-bg")}>
                    <span className="w-5 shrink-0 text-center text-subtitle-s">{i+1}</span>
                    <Cover game={r} />
                    <span className="min-w-0 flex-1 break-words text-subtitle-s">{r.title}</span>
                    <b className="text-subtitle">{formatCount(r.totals[metric])}</b>
                  </button>
                </li>
              ))}
            </ol>
            <div className="flex items-center justify-between border-t border-line px-3 pt-4 text-ink-2">
              전체 {labels[metric]}<b className="text-title-3 text-ink">{formatCount(total)}</b>
            </div>
          </section>
          <section ref={detail} className="flex min-w-0 scroll-mt-28 flex-col gap-5 rounded-xl border border-line bg-surface p-4 sm:p-6 lg:sticky lg:top-24">
            <div className="flex items-center gap-4">
              <Cover key={game.slug} game={game} large />
              <h2 className="break-words text-title-3 sm:text-title-2">{game.title}</h2>
            </div>
            <div className="grid grid-cols-4 border-b border-line">
              {metrics.map(m => (
                <button key={m} aria-pressed={m === metric} onClick={() => { setSlug(game.slug); setMetric(m); }}
                  className={cx("min-w-0 border-b-4 pb-3 text-left hover:bg-bg", metric === m ? "border-primary" : "border-transparent")}>
                  <span className={cx("block text-label-s text-ink-2 sm:text-label-l", m !== "views" && "border-l border-line pl-2 sm:pl-5")}>
                    {labels[m]}<b className="mt-1 block break-all text-subtitle text-ink sm:text-title-2">{formatCount(game.totals[m])}</b>
                  </span>
                </button>
              ))}
            </div>
            <DashboardChart key={game.slug + metric + period.from + period.to} points={series(game, period, metric)} compare={range !== 0} label={labels[metric]} />
            <div className="border-t border-line pt-4 text-body-xs text-ink-3">
              <p>{explanation[metric]}</p>
              {metric !== "views" && (!game.since || game.since > period.from) &&
                <p className="mt-1">{game.since && game.since <= period.to ? game.since + "부터 집계합니다. " : ""}— 표시는 수집 전입니다.</p>}
            </div>
          </section>
        </div>
      )}
    </>
  );
}
