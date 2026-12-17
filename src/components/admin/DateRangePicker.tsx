import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useRef, useState } from "react";
import { calendarDays, presets, rangeText, shift, type DashboardRange, type Period } from "@/lib/admin/dashboard";
import { cx } from "@/lib/format";
import { control, note, Segments } from "./growth/Shared";

type Props = Period & {
  range: DashboardRange;
  first: string;
  today: string;
  apply: (range: DashboardRange, period?: Period) => void;
};

const icon = "grid size-9 place-items-center rounded-full hover:bg-chip disabled:opacity-25";

export function DateRangePicker({ range, first, today, from, to, apply }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState({ from, to });
  const [month, setMonth] = useState(to.slice(0, 7));
  const [choosingEnd, setChoosingEnd] = useState(false);
  const custom = range === "custom";
  const valid = first <= draft.from && draft.from <= draft.to && draft.to <= today;
  const days = valid ? (Date.parse(draft.to) - Date.parse(draft.from)) / 86400000 + 1 : 0;

  function open() {
    setDraft({ from, to });
    setMonth(to.slice(0, 7));
    setChoosingEnd(false);
    dialog.current?.showModal();
  }

  function select(date: string) {
    if (!choosingEnd) setDraft({ from: date, to: date });
    else if (date < draft.from) setDraft({ from: date, to: draft.from });
    else setDraft({ from: draft.from, to: date });
    setChoosingEnd(!choosingEnd);
  }

  return <>
    <Segments<DashboardRange> label="조회 기간" items={presets.filter(([key]) => key !== "yesterday" || first < today)}
      selected={range} change={key => apply(key)} />
    <button type="button" aria-haspopup="dialog" onClick={open}
      className={cx(control, "min-w-0 max-sm:gap-1 max-sm:px-1", custom && "border-primary text-brand-600")}>
      <CalendarDays size={16} />
      <span className={custom ? "sr-only" : ""}>직접 설정</span>
      {custom && rangeText({ from, to })}
      <ChevronDown size={14} />
    </button>
    <dialog ref={dialog} aria-labelledby="growth-range"
      className="fixed inset-0 m-auto max-h-[92dvh] w-[calc(100%-24px)] max-w-[420px] overflow-auto rounded-2xl bg-white p-4 text-ink shadow-xl backdrop:bg-ink/35 sm:p-6">
      <form onSubmit={e => {
        e.preventDefault();
        if (!valid) return;
        dialog.current?.close();
        apply("custom", draft);
      }}>
        <div className="flex items-center justify-between">
          <h2 className="text-title-3" id="growth-range">기간 설정</h2>
          <button type="button" className={icon} aria-label="기간 설정 닫기" onClick={() => dialog.current?.close()}><X size={18} /></button>
        </div>
        <p className={note}>{first}부터 오늘까지 · 한국 시간</p>
        <div className="my-4 grid grid-cols-2 gap-2">
          {(["from", "to"] as const).map(key => <label key={key} className="flex min-w-0 flex-col gap-1 text-label font-bold">
            {key === "from" ? "시작일" : "종료일"}
            <input type="date" required className={cx(control, "w-full min-w-0 max-sm:px-1")} value={draft[key]} min={first} max={today}
              onChange={e => {
                const date = e.target.value;
                setDraft({ ...draft, [key]: date });
                setChoosingEnd(false);
                if (date >= first && date <= today) setMonth(date.slice(0, 7));
              }} />
          </label>)}
        </div>
        <div className="flex items-center justify-between">
          <button type="button" className={icon} aria-label="이전 달" disabled={month <= first.slice(0, 7)}
            onClick={() => setMonth(shift(month + "-01", -1).slice(0, 7))}><ChevronLeft size={18} /></button>
          <strong aria-live="polite">{month.slice(0, 4)}년 {Number(month.slice(5))}월</strong>
          <button type="button" className={icon} aria-label="다음 달" disabled={month >= today.slice(0, 7)}
            onClick={() => setMonth(shift(month + "-01", 31).slice(0, 7))}><ChevronRight size={18} /></button>
        </div>
        <div className="mt-2 grid grid-cols-7 gap-y-1 text-center text-label">
          {Array.from("일월화수목금토", day => <span key={day} className={note}>{day}</span>)}
          {calendarDays(month).map((date, i) => {
            if (!date) return <span key={i} />;
            const selected = valid && date >= draft.from && date <= draft.to;
            const start = selected && date === draft.from;
            const end = selected && date === draft.to;
            return <button key={date} type="button" aria-label={date} aria-pressed={selected}
              disabled={date < first || date > today} onClick={() => select(date)}
              className={cx("h-10 font-bold disabled:text-ink-3 disabled:opacity-35 enabled:hover:underline",
                start && "rounded-l-full", end && "rounded-r-full",
                start || end ? "bg-primary text-white" : selected ? "bg-brand-100 text-brand-600" : "rounded-full enabled:hover:bg-chip")}>
              {Number(date.slice(-2))}
            </button>;
          })}
        </div>
        <p role="status" className={cx("mt-4 text-label", valid ? "text-ink-2" : "text-blood")}>
          {valid ? choosingEnd ? "총 1일 · 다른 날짜를 누르면 기간이 늘어나요." : "총 " + days + "일"
            : draft.from && draft.to && draft.from > draft.to ? "종료일이 시작일보다 빨라요." : "조회 가능한 날짜를 입력해 주세요."}
        </p>
        <div className="mt-4 flex gap-2">
          <button type="button" className={control} onClick={() => dialog.current?.close()}>취소</button>
          <button type="submit" disabled={!valid} className="h-10 flex-1 rounded-md bg-primary text-label font-bold text-white disabled:opacity-50">적용하기</button>
        </div>
      </form>
    </dialog>
  </>;
}
