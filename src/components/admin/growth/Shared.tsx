import Image from "next/image";
import { useState, type ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight, ChevronRight, type LucideIcon } from "lucide-react";
import { channelRows, funnel, formatCount as count, percent, ratio, type Funnel, type Game, type Report } from "@/lib/admin/dashboard";
import type { GrowthData } from "@/lib/admin/growth-schema";
import { cx } from "@/lib/format";
import { adminArtworkPreview } from "@/lib/test-artwork";
import widths from "@/lib/bundled-widths.json";
import "./tables.css";

export const control = "inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md border border-line bg-surface px-3 text-label font-bold text-ink-2 transition-colors hover:border-brand-300 disabled:opacity-50";
export const link = "inline-flex items-center gap-1 text-label font-bold text-brand-600 hover:underline";
export const split = "grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(350px,1fr)]";
export const note = "text-body-xs text-ink-3";
export const panel = "min-w-0 rounded-xl border border-line bg-surface";

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cx(panel, "flex flex-col gap-4 p-4 sm:p-6", className)}>{children}</section>;
}

export function Heading({ title, sub, children }: { title: string; sub?: ReactNode; children?: ReactNode }) {
  return <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
    <div>
      <h2 className="text-subtitle">{title}</h2>
      {sub && <p className={cx(note, "mt-1")}>{sub}</p>}
    </div>
    {children}
  </div>;
}

export function Segments<T extends string | number>({ items, selected, change, label }: {
  items: readonly (readonly [T, string])[]; selected: T; change: (key: T) => void; label: string;
}) {
  return <div role="group" aria-label={label} className="inline-flex max-w-full rounded-md bg-chip p-1 max-sm:col-span-2">
    {items.map(([id, text]) => <button key={id} type="button" aria-pressed={selected === id}
      className={cx("flex-1 rounded-sm px-2.5 py-1.5 text-label font-bold transition-colors sm:px-3",
        selected === id ? "bg-white text-brand-600 shadow-xs" : "text-ink-2 hover:text-ink")}
      onClick={() => change(id)}>{text}</button>)}
  </div>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="grid min-h-24 flex-1 place-content-center rounded-lg bg-[#f6f9fd] px-5 py-6 text-center text-body-s text-ink-3">{children}</p>;
}

export function Cover({ game, large = false }: { game: Game; large?: boolean }) {
  const [failed, setFailed] = useState(false);
  const path = "/artwork/" + game.slug + "/poster.webp";
  const src = adminArtworkPreview(game.image, game.slug, "card")
    ?? (game.image?.startsWith("https://") ? game.image : null)
    ?? (Object.hasOwn(widths, path) ? path.replace(".webp", "-320.webp") : null);
  const style = cx("shrink-0 rounded-md bg-chip object-cover", large ? "size-16 sm:size-20" : "size-10");
  return src && !failed
    ? <Image unoptimized width={80} height={80} className={style} src={src} alt="" onError={() => setFailed(true)} />
    : <span className={cx(style, "grid place-items-center text-subtitle text-ink-2")}>{game.title.slice(0, 1)}</span>;
}

export function Connection({ game }: { game: Report }) {
  if (game.live) return null;
  return <span className={cx("inline-flex w-fit rounded-sm px-1.5 py-0.5 text-[11px] font-bold",
    game.pending ? "bg-warn-bg text-warn-fg" : "bg-chip text-ink-2")}>{game.pending ? "미연동" : "수집 대기"}</span>;
}

export function Delta({ value, prior, rate = false }: { value: number | null; prior?: number | null; rate?: boolean }) {
  if (prior == null || value == null) return null;
  const diff = value - prior;
  const Icon = diff > 0 ? ArrowUpRight : ArrowDownRight;
  const text = rate ? (Math.abs(diff) * 100).toFixed(1) + "%p"
    : prior ? percent(Math.abs(diff) / prior) : "+" + count(value);
  return <span className={cx("inline-flex items-center whitespace-nowrap text-label-s font-bold tabular-nums",
    !diff ? "text-ink-3" : diff > 0 ? "text-[#06775e]" : "text-[#ba4255]")}
    title={"비교 기간 " + (rate ? percent(prior) : count(prior))}>
    {diff !== 0 && <><span className="sr-only">{diff > 0 ? "증가 " : "감소 "}</span><Icon size={14} strokeWidth={2.5} /></>}
    {diff ? text : "변동 없음"}
  </span>;
}

export type Stat = {
  label: string; value: number | null; prior?: number | null; sub?: ReactNode;
  icon?: LucideIcon; suffix?: string;
};

export function Stats({ items, selected, onSelect }: {
  items: Stat[]; selected?: number; onSelect?: (index: number) => void;
}) {
  return <div className={cx("grid min-w-0 grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line",
    items.length === 5 ? "md:grid-cols-5" : items.length === 3 ? "md:grid-cols-3" : "md:grid-cols-4")}>
    {items.map(({ label, value, sub, prior, icon: Icon, suffix }, i) => {
      const active = selected === i;
      const content = <>
        <span className={cx("flex items-center gap-2 text-label font-bold", active ? "text-brand-600" : "text-ink-2")}>
          {Icon && <Icon size={16} strokeWidth={2} />}{label}
        </span>
        <span className={cx("flex flex-wrap items-center gap-x-2 text-title-2 font-extrabold tabular-nums lg:text-[30px]", active && "text-brand-600")}>
          <span>{count(value)}{value != null && suffix}</span><Delta value={value} prior={prior} />
        </span>
        {sub && <span className={note}>{sub}</span>}
      </>;
      const style = cx("flex min-w-0 flex-col gap-1.5 bg-surface px-4 py-4 text-left sm:px-5 sm:py-5",
        i === 0 && items.length % 2 === 1 && "col-span-2 md:col-span-1",
        i === 0 && items.length === 5 && "max-md:flex-row max-md:items-center max-md:justify-between max-md:py-2",
        onSelect && "border-b-[3px] transition-colors hover:bg-[#f8fbff] focus-visible:outline-offset-[-3px]",
        active ? "border-primary bg-[#f8fbff]" : "border-transparent");
      return onSelect ? <button className={style} type="button" key={label} onClick={() => onSelect(i)}
        aria-pressed={active} aria-label={label + " 추이 " + count(value)}>{content}</button>
        : <div key={label} className={style}>{content}</div>;
    })}
  </div>;
}

export function Meter({ value, color = "#2478ce" }: { value: number | null; color?: string }) {
  return <div className="h-2 overflow-hidden rounded-full bg-chip" aria-hidden>
    <div className="h-full rounded-full" style={{ width: (value ?? 0) * 100 + "%", background: color }} />
  </div>;
}

export function Conversion({ value: f, prior }: { value: Funnel; prior?: Funnel | null }) {
  const steps = [
    ["연동 방문", f.entries, null, null, "#a8caef"],
    ["시작", f.started, f.startRate, prior?.startRate, "#61a5e9"],
    ["완료", f.finished, f.completionRate, prior?.completionRate, "#2b7cce"],
    ["공유", f.shared, f.shareRate, prior?.shareRate, "#2253a8"],
  ] as const;
  return <Card>
    <Heading title="방문 전환" sub="한 방문에서 각 단계에 도달한 비율" />
    <div className="flex flex-1 flex-col justify-evenly gap-4">
      {steps.map(([label, n, rate, before, color], i) => <div key={label}>
        <div className="mb-1.5 flex items-center gap-2 text-label">
          <span className="min-w-15 text-ink-2">{label}</span>
          <b className="text-subtitle-s">{count(n)}</b>
          <span className="ml-auto"><Delta value={rate} prior={before} rate /></span>
          <span className="text-right font-bold text-brand-600">{i ? percent(rate) : "기준"}</span>
        </div>
        <Meter color={color} value={ratio(n, f.entries)} />
      </div>)}
    </div>
    <p className={cx(note, "border-t border-line pt-3")}>막대는 연동 방문 대비, 비율은 직전 단계 대비예요.
      {f.details > f.entries && " 연동이 확인되지 않은 " + count(f.details - f.entries) + "건은 제외했어요."}</p>
  </Card>;
}

export function Table({ children, title, sticky = false }: { children: ReactNode; title: string; sticky?: boolean }) {
  return <div className="growth-scroll" tabIndex={0} role="region" aria-label={title}>
    <table className={cx("growth-table", sticky && "growth-pinned")}><caption className="sr-only">{title}</caption>{children}</table>
  </div>;
}

const channels: Record<string,string> = {
  COPY: "링크 복사", DEVICE: "기기 공유", INSTAGRAM: "인스타 스토리", KAKAO: "카카오톡",
};
export function Referrals({ data, slug }: { data: GrowthData; slug?: string }) {
  const rows = channelRows(data, slug);
  const total = rows.reduce((n,r) => n + r.sessions, 0);
  const starts = rows.reduce((n,r) => n + r.started, 0);
  const missing = data.from < data.identityFrom;
  return <Card>
    <Heading title="공유로 이어진 방문" sub="공유한 게임에 다시 들어온 본인 방문은 제외해요." >
      {!missing && total > 0 && <span className="inline-flex items-center gap-1 rounded-md bg-brand-50 px-3 py-1.5 text-label font-bold text-brand-600">
        유입 {count(total)} <ChevronRight size={14} /> 시작 {count(starts)} · {percent(ratio(starts, total))}</span>}
    </Heading>
    {rows.length ? <Table title="공유 방식별 유입과 전환">
      <thead><tr><th>방식</th><th>동작 수</th><th>확인된 공유</th><th>유입</th><th>시작</th><th>완료</th><th>재공유</th></tr></thead>
      <tbody>{rows.map(r => <tr key={r.channel}>
        <th scope="row">{channels[r.channel] ?? r.channel}</th><td>{count(r.actions)}</td>
        <td>{r.channel === "COPY" ? "—" : count(r.confirmed)}</td>
        {[r.sessions, r.started, r.finished, r.shared].map((v,i) => <td key={i}>{missing ? "—" : count(v)}</td>)}
      </tr>)}</tbody>
    </Table> : <Empty>공유하거나 복사한 링크를 통해 방문하면 여기에서 이후 행동을 확인할 수 있어요.</Empty>}
    <p className={note}>{missing ? "방문 연결은 최근 180일 안의 기간에서만 확인할 수 있어요." :
      "동작과 확인은 링크를 만든 날짜, 유입부터 재공유까지는 도착한 날짜 기준이에요. 한 세션에서 같은 게임은 한 번만 세요. 링크 복사는 공유 수에 포함하지 않아요."}</p>
  </Card>;
}

export function Devices({ rows, data }: { rows: GrowthData["funnels"]; data: GrowthData }) {
  const devices = (["MOBILE", "DESKTOP"] as const).map(device => ({
    name: device === "MOBILE" ? "모바일" : "데스크톱",
    value: funnel(rows.filter(r => r.device === device), data),
  }));
  const n = devices.reduce((sum,d) => sum + d.value.details,0);
  return <Card>
    <Heading title="기기별 전환" sub="화면 너비와 터치 환경으로 구분한 상세 방문이에요." />
    {n ? <>
      <div className="flex h-3 overflow-hidden rounded-full bg-chip" aria-hidden>
        {devices.map(({name,value},i) => <div key={name} className={i ? "bg-[#9bc5ed]" : "bg-primary"}
          style={{ width: (value.details / n * 100) + "%" }} />)}
      </div>
      <Table title="기기별 상세 방문과 단계별 전환">
        <thead><tr><th>기기</th><th>상세 방문</th><th>연동 방문</th><th>시작률</th><th>완료율</th><th>공유율</th></tr></thead>
        <tbody>{devices.map(({ name, value: v },i) => <tr key={name}>
          <th scope="row"><span className={cx("mr-2 inline-block size-2.5 rounded-full", i ? "bg-[#9bc5ed]" : "bg-primary")} />{name}</th>
          <td>{count(v.details)} · {percent(ratio(v.details, n))}</td><td>{count(v.entries)}</td>
          <td>{percent(v.startRate)}</td><td>{percent(v.completionRate)}</td><td>{percent(v.shareRate)}</td>
        </tr>)}</tbody>
      </Table>
    </> : <Empty>상세 방문이 들어오면 기기별 전환율을 비교할 수 있어요.</Empty>}
  </Card>;
}

export function downloadCsv(body: string, filename: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([body], { type: "text/csv;charset=utf-8" }));
  link.download = "wibble-" + filename + ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
