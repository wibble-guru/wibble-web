import { ArrowDown, ArrowUp, ChevronsUpDown, ChevronRight, Search } from "lucide-react";
import { useState } from "react";
import { duration, formatCount as count, labels, metrics, percent, sortReports, type Report, type SortKey } from "@/lib/admin/dashboard";
import { Card, Connection, control, Cover, Empty, Heading, note, Table } from "./Shared";
import { cx } from "@/lib/format";

const names = { ...labels, startRate: "시작률", completionRate: "완료율", shareRate: "공유율", average: "완료 시간", referrals: "공유 유입" };
const columns: SortKey[] = [...metrics, "startRate", "completionRate", "shareRate", "referrals", "average"];
const rates = ["startRate", "completionRate", "shareRate"] as const;

export function useGameTable(rows: Report[]) {
  const [sort, setSort] = useState<SortKey>("views");
  const [descending, setDescending] = useState(true);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const categories = (row: Report) => row.info?.categories.split(", ").filter(Boolean) ?? [];
  const options = [...new Set(rows.flatMap(categories))];
  const matches = rows.filter(r => (!category || categories(r).includes(category))
    && r.title.toLowerCase().includes(query.trim().toLowerCase()));
  return { sorted: sortReports(matches, sort, descending), total: rows.length, sort, setSort, descending, setDescending,
    options, query, setQuery, category, setCategory };
}

export type GameTableState = ReturnType<typeof useGameTable>;

export function GameTable({ table, open, expired, filters = false }: {
  table: GameTableState; open: (slug: string) => void; expired: boolean; filters?: boolean;
}) {
  const { sorted, total, sort, setSort, descending, setDescending, options, query, setQuery, category, setCategory } = table;
  const visible = columns.filter(key => !(expired && key === "referrals") && (filters || key !== "average"));
  return <Card>
    <Heading title="게임별 성과" sub="열 제목을 눌러 정렬하고 게임을 선택해 문항과 결과를 살펴보세요.">
      {filters && <div className="flex min-w-0 flex-wrap gap-2">
        <label className={cx(control, "min-w-0 shrink focus-within:border-primary")}>
          <Search size={15} className="text-ink-3" /><input className="w-30 outline-none" aria-label="게임 검색"
            type="search" placeholder="게임 검색" value={query} onChange={e => setQuery(e.target.value)} />
        </label>
        <select aria-label="카테고리 선택" className={control} value={category} onChange={e => setCategory(e.target.value)}>
          <option value="">전체 카테고리</option>
          {options.map(name => <option key={name}>{name}</option>)}
        </select>
      </div>}
    </Heading>
    {sorted.length ? <Table title="게임별 성과 비교" sticky>
      <thead><tr>
        <th scope="col">게임 · {sorted.length}개</th>
        {visible.map(key => {
          const Mark = sort !== key ? ChevronsUpDown : descending ? ArrowDown : ArrowUp;
          return <th key={key} scope="col" aria-sort={sort === key ? descending ? "descending" : "ascending" : undefined}>
            <button type="button" onClick={() => { setSort(key); setDescending(sort === key ? !descending : true); }}>
              {names[key]}<Mark size={13} aria-hidden />
            </button>
          </th>;
        })}
      </tr></thead>
      <tbody>{sorted.map(r => <tr key={r.slug}>
        <th scope="row">
          <button type="button" className="w-full text-left" onClick={() => open(r.slug)} aria-label={r.title + " 상세 분석"}>
            <div className="mr-1 hidden sm:block"><Cover game={r} /></div>
            <span className="flex w-27 flex-col gap-1 whitespace-normal sm:w-42">
              <span className="line-clamp-2 break-keep">{r.title}</span>
              <Connection game={r} />
              {filters && r.live && <span className="text-xs font-medium text-ink-3">{r.info?.categories}</span>}
            </span>
            <ChevronRight size={14} className="ml-auto shrink-0 text-ink-3" />
          </button>
        </th>
        {metrics.map(key => <td key={key} className={sort === key ? "font-bold text-brand-600" : ""}>{count(r.totals[key])}</td>)}
        {rates.map((key,i) => {
          const base = [r.funnel.entries, r.funnel.started, r.funnel.finished][i];
          const value = [r.funnel.started, r.funnel.finished, r.funnel.shared][i];
          return <td key={key} className={sort === key ? "font-bold text-brand-600" : ""} title={count(value) + " / " + count(base) + " 방문"}>
            {percent(r.funnel[key])}</td>;
        })}
        {!expired && <td>{count(r.referrals)}</td>}
        {filters && <td>{duration(r.funnel.average)}</td>}
      </tr>)}</tbody>
    </Table> : <Empty>{total ? "조건에 맞는 게임이 없어요." : "공개한 게임이 없어요."}</Empty>}
    <p className={note}>시작률은 연동 방문, 완료율은 시작 방문, 공유율은 완료 방문 기준이에요. 분모가 없거나 수집 전이면 —로 표시해요.</p>
  </Card>;
}
