import { ArrowRight, ChartScatter } from "lucide-react";
import { useState } from "react";
import { formatCount as count, funnel, percent, type Report } from "@/lib/admin/dashboard";
import type { GrowthData } from "@/lib/admin/growth-schema";
import { minimum, quadrants } from "@/lib/admin/opportunities";
import { cx, formatCount as compact } from "@/lib/format";
import { Card, Empty, Heading, link, note, Table } from "./Shared";
import { GameTable, type GameTableState } from "./GameTable";
import { Detail } from "./Detail";

type Open = (slug: string) => void;
type Props = { rows: Report[]; data: GrowthData; open: Open };

function Matrix({ rows, open }: Omit<Props, "data">) {
  const [active, setActive] = useState("");
  const points = rows.filter(row => row.funnel.shareRate !== null)
    .sort((a,b) => b.funnel.completedPlays - a.funnel.completedPlays);
  const cuts = quadrants(rows);
  const xMax = Math.max(4, Math.ceil(Math.max(...points.map(r => r.totals.views)) * 1.1 / 4) * 4);
  const yMax = Math.min(1, Math.max(.1, Math.ceil(Math.max(...points.map(r => r.funnel.shareRate!)) * 11) / 10));
  const size = Math.max(1, ...points.map(r => r.funnel.completedPlays));
  const ticks = [0, .25, .5, .75, 1];
  const highlighted = points.find(row => row.slug === active);
  const color = (row: Report) => row.funnel.finished < minimum ? "#8198b5" :
    cuts?.promote.includes(row) ? "#078572" : cuts?.improve.includes(row) ? "#ce7327" : "#277ad2";
  return <Card>
    <Heading title="조회수와 공유율" sub="원 크기는 완료한 판 수예요. 게임을 선택하면 상세 분석으로 이동해요.">
      <span className={cx(note, "inline-flex items-center gap-1.5")}><ChartScatter size={15} />완료 방문 {minimum}건 미만은 회색</span>
    </Heading>
    {points.length ? <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="min-w-0">
        <div className="relative mt-5 mr-6 mb-13 ml-14 h-52 sm:h-64">
          {ticks.map(t => <div key={t}>
            <div className="absolute inset-x-0 border-t border-dashed border-[#dce7f5]" style={{bottom: t * 100 + "%"}}>
              <span className="absolute top-0 right-full mr-2 -translate-y-1/2 text-xs text-ink-3">
                {+(t * yMax * 100).toFixed(1)}%</span>
            </div>
            <div className="absolute inset-y-0 border-l border-dashed border-[#dce7f5]" style={{left: t * 100 + "%"}}>
              <span className="absolute top-full left-0 mt-4 -translate-x-1/2 text-xs text-ink-3">{compact(t * xMax)}</span>
            </div>
          </div>)}
          {cuts && <>
            <div className="absolute inset-x-0 border-t border-dashed border-[#94a6bf]" style={{bottom: cuts.y / yMax * 100 + "%"}} />
            <div className="absolute inset-y-0 border-l border-dashed border-[#94a6bf]" style={{left: cuts.x / xMax * 100 + "%"}} />
          </>}
          {points.map((r,i) => {
            const diameter = 18 + Math.sqrt(r.funnel.completedPlays / size) * 28;
            const x = 100 * r.totals.views / xMax, y = 100 * r.funnel.shareRate! / yMax;
            return <button key={r.slug} type="button" aria-label={r.title + " 조회수 " + r.totals.views + " 공유율 " + percent(r.funnel.shareRate)}
              className="absolute grid -translate-x-1/2 translate-y-1/2 place-items-center rounded-full border-2 border-white text-xs font-extrabold text-white shadow-xs transition-opacity focus-visible:outline-2 focus-visible:outline-primary"
              style={{ left: x + "%", bottom: y + "%", width: diameter, height: diameter, background: color(r),
                opacity: !highlighted || highlighted === r ? .95 : .4, zIndex: highlighted === r ? 2 : 1 }}
              onFocus={() => setActive(r.slug)} onBlur={() => setActive("")}
              onMouseEnter={() => setActive(r.slug)} onMouseLeave={() => setActive("")} onClick={() => open(r.slug)}>
              {i + 1}
              {highlighted === r && <span className={cx("pointer-events-none absolute w-max max-w-[200px] rounded-md bg-ink px-3 py-2 text-left text-xs leading-5 font-medium text-white shadow-md",
                x > 50 ? "right-0" : "left-0", y > 50 ? "top-full mt-1" : "bottom-full mb-1")}>
                <strong className="block">{r.title}</strong>조회 {count(r.totals.views)} · 완료 {count(r.funnel.completedPlays)}<br />
                공유율 {percent(r.funnel.shareRate)}
              </span>}
            </button>;
          })}
          <span className="absolute top-full left-1/2 mt-9 -translate-x-1/2 text-label-s text-ink-3">조회수</span>
        </div>
      </div>
      <div className="flex flex-col justify-center gap-1">
        {points.map((r,i) => <button key={r.slug} type="button" className={cx("flex items-center gap-2 rounded-md p-2 text-left text-label hover:bg-brand-50", r === highlighted && "bg-brand-50")}
          onMouseEnter={() => setActive(r.slug)} onMouseLeave={() => setActive("")} onFocus={() => setActive(r.slug)}
          onBlur={() => setActive("")} onClick={() => open(r.slug)}>
          <span className="grid size-5 shrink-0 place-items-center rounded-full text-xs font-bold text-white" style={{ background: color(r) }}>{i+1}</span>
          <span className="line-clamp-1">{r.title}</span><b className="ml-auto">{percent(r.funnel.shareRate)}</b>
        </button>)}
      </div>
    </div> : <Empty>완료한 방문이 생기면 게임별 조회수와 공유율을 비교할 수 있어요.</Empty>}
    {cuts ? <div className="grid gap-3 border-t border-line pt-4 sm:grid-cols-2">
      {([["노출 확대 후보", cuts.promote, "text-[#087763]"], ["공유 개선 후보", cuts.improve, "text-[#9d5314]"]] as const).map(([label, games, color]) =>
        <div key={label} className="flex flex-col items-start gap-2">
          <b className={cx("text-label-l",color)}>{label}</b>
          {games.length ? games.map(r => <button key={r.slug} className={link} onClick={() => open(r.slug)}>{r.title} <ArrowRight size={14} /></button>) :
            <p className={note}>현재 조건에 맞는 게임이 없어요.</p>}
        </div>)}
      <p className={cx(note, "sm:col-span-2")}>점선은 완료 방문 {minimum}건 이상인 게임을 기준으로 그렸어요. 조회수 중앙값은 {count(cuts.x)}회, 공유율 중앙값은 {percent(cuts.y)}예요.</p>
    </div> : <p className={note}>완료 방문이 {minimum}건 이상인 게임이 두 개 이상이면 중앙값을 기준으로 노출이나 공유 개선을 시험할 게임을 표시해요.</p>}
  </Card>;
}

function Categories({ rows, data }: Omit<Props, "open">) {
  const groups = new Map<string, Report[]>();
  for (const row of rows) {
    for (const category of (row.info?.categories || "미분류").split(", ")) {
      const games = groups.get(category) ?? [];
      games.push(row);
      groups.set(category, games);
    }
  }
  const categories = Array.from(groups, ([category, games]) => ({
    category, n: games.length, views: games.reduce((n,g) => n + g.totals.views, 0),
    funnel: funnel(games.flatMap(g => g.rows), data),
  })).sort((a,b) => b.views - a.views);
  if (!categories.length) return null;
  return <Card>
    <Heading title="카테고리별 성과" sub="게임에 여러 카테고리가 있으면 각각에 포함돼요." />
    <Table title="카테고리별 조회수와 방문 전환">
      <thead><tr><th>카테고리</th><th>게임</th><th>조회수</th><th>연동 방문</th><th>시작률</th><th>완료율</th><th>공유율</th></tr></thead>
      <tbody>{categories.map(c => <tr key={c.category}>
        <th scope="row">{c.category}</th><td>{count(c.n)}</td><td>{count(c.views)}</td><td>{count(c.funnel.entries)}</td>
        <td>{percent(c.funnel.startRate)}</td><td>{percent(c.funnel.completionRate)}</td><td>{percent(c.funnel.shareRate)}</td>
      </tr>)}</tbody>
    </Table>
  </Card>;
}

export function Content({ data, rows, open, slug, table }: Props & { slug: string; table: GameTableState }) {
  const selected = rows.find(row => row.slug === slug);
  return selected ? <Detail key={selected.slug} data={data} rows={rows} game={selected} open={open} /> : <>
    <Matrix rows={rows} open={open} />
    <GameTable table={table} open={open} filters expired={data.from < data.identityFrom} />
    <Categories rows={rows} data={data} />
  </>;
}
