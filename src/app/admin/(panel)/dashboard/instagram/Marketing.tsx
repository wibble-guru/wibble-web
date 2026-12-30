"use client";
import "./mobile.css";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { ArrowLeft, RefreshCw, Download, ImageIcon } from "lucide-react";
import {
  Card,
  Heading,
  Empty,
  control,
  link,
  note,
  downloadCsv,
} from "@/components/admin/growth/Shared";
import { kst } from "@/lib/admin/dashboard";
import type { IG, Media, Plan, Point } from "@/lib/admin/instagram";
import { hour, day, csv, gain } from "@/lib/admin/instagram-metrics";
import {
  AccountChart,
  Compare,
  Heatmap,
  kind,
  fmt,
  rate,
  title,
  metricNames,
} from "./Charts";
import { Impact, Editor, Conversion, GameOptions } from "./Conversion";

const states: Record<string, string> = {
  ready: "수집 정상",
  auth: "토큰 재인증 필요",
  wrong_account: "계정 불일치",
  unconfigured: "계정 설정 필요",
  limited: "호출 한도 · 재시도 대기",
  waiting: "수집 대기",
  partial: "일부 지표 누락",
  error: "수집 오류",
};
const tabs = [
  "마케팅 개요",
  "게시물 분석",
  "업로드 분석",
  "유입·전환",
  "실험 기록",
];
const date = (t: number) => kst(new Date(t).toISOString()).slice(0, 10);
const latest = (m: Media) => m.history.at(-1);
const keys = Object.keys(metricNames) as (keyof typeof metricNames)[];
const labels = ["조회", "도달", "좋아요", "댓글", "공유", "저장", "반응"];
function Thumbnail({ media }: { media: Media }) {
  const [failed, set] = useState(false);
  const src = media.post.thumbnail;
  return src &&
    !failed &&
    /^https:\/\/[\w.-]+\.(cdninstagram\.com|fbcdn\.net)\//.test(src) ? (
    <Image
      alt=""
      src={src}
      unoptimized
      width={44}
      height={54}
      className="h-14 w-11 rounded-md object-cover"
      referrerPolicy="no-referrer"
      onError={() => set(true)}
    />
  ) : (
    <span className="grid h-14 w-11 shrink-0 place-items-center rounded-md bg-chip text-brand-600">
      <ImageIcon size={18} />
    </span>
  );
}
function Numbers({ rows }: { rows: [string, string, string?][] }) {
  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {rows.map(([name, value, sub]) => (
        <div
          key={name}
          className="rounded-xl border border-line bg-surface p-4"
        >
          <span className="text-label font-bold text-ink-3">{name}</span>
          <p className="mt-2 text-title-2 font-bold">{value}</p>
          {sub && <p className={note}>{sub}</p>}
        </div>
      ))}
    </div>
  );
}
const when = (m: Media) => kst(m.post.publishedAt).slice(5, 16);
function PostDetail({ m, now }: { m: Media; now: number }) {
  const p = latest(m);
  return (
    <Card>
      <Heading
        title={title(m)}
        sub={
          kind(m) +
          " · " +
          when(m) +
          " 게시 · " +
          fmt((now - Date.parse(m.post.publishedAt)) / hour) +
          "시간 경과"
        }
      >
        <a
          className={link}
          href={m.post.permalink}
          target="_blank"
          rel="noreferrer"
        >
          원본 보기 ↗
        </a>
      </Heading>
      <p className="whitespace-pre-wrap break-words text-body-s text-ink-2">
        {m.post.caption}
      </p>
      <Numbers
        rows={[
          ...keys.map((k): [string, string] => [metricNames[k], fmt(p?.[k])]),
          ["참여율", rate(p?.interactions, p?.reach), "반응 ÷ 도달"],
          ["공유율", rate(p?.shares, p?.reach), "공유 ÷ 도달"],
          ["저장률", rate(p?.saved, p?.reach), "저장 ÷ 도달"],
          [
            "평균 시청",
            p?.averageMs == null ? "—" : fmt(p.averageMs / 1000) + "초",
          ],
          ["총 시청", p?.watchMs == null ? "—" : fmt(p.watchMs / 60000) + "분"],
        ]}
      />
    </Card>
  );
}
function exportRows(items: Media[]) {
  const row = (m: Media, p: Point) => [
    m.post.id,
    title(m),
    kind(m),
    kst(m.post.publishedAt),
    kst(p.at),
    ...keys.map((k) => p[k]),
    p.averageMs,
    p.watchMs,
    m.post.permalink,
  ];
  downloadCsv(
    csv([
      [
        "게시물 ID",
        "제목",
        "유형",
        "게시 KST",
        "관측 KST",
        ...labels,
        "평균 시청(ms)",
        "총 시청(ms)",
        "원본",
      ],
      ...items.flatMap((m) => m.history.map((p) => row(m, p))),
    ]),
    "instagram",
  );
}
type Props = { data: IG; plan: Plan; games: { slug: string; title: string }[] };
export default function Marketing({ data, plan, games }: Props) {
  const router = useRouter(),
    [pending, refresh] = useTransition();
  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) router.refresh();
    }, 300000);
    return () => clearInterval(timer);
  }, [router]);
  const now = Date.parse(data.measuredAt),
    today = date(now),
    first = date(now - 89 * day);
  const [tab, go] = useState(0),
    [from, setFrom] = useState(date(now - 6 * day)),
    [to, setTo] = useState(today);
  const [type, setType] = useState(""),
    [slug, setSlug] = useState(""),
    [sort, order] = useState("latest"),
    [query, search] = useState("");
  const [selected, choose] = useState<string[]>([]),
    [focus, open] = useState("");
  const notes = new Map(plan.notes.map((n) => [n.mediaId, n]));
  const valid = from >= first && to <= today && to >= from;
  const inPeriod = (at: string) =>
    kst(at).slice(0, 10) >= from && kst(at).slice(0, 10) <= to;
  const accounts = data.accounts.filter((a) => inPeriod(a.at));
  const last = data.accounts.at(-1);
  const stale = last && now - Date.parse(last.at) > 20 * 60000;
  const latestAccount = accounts.at(-1),
    metrics = accounts.findLast((a) => a.views != null);
  const difference = (v?: number | null, b?: number | null) =>
    v == null || b == null ? "—" : (v > b ? "+" : "") + fmt(v - b);
  const matched = data.media.filter((m) => {
    if (tab === 0 || tab === 3) return inPeriod(m.post.publishedAt);
    const n = notes.get(m.post.id);
    return (
      inPeriod(m.post.publishedAt) &&
      (!type || kind(m) === type) &&
      (!slug || slug === n?.slug) &&
      [m.post.caption, n?.tags, n?.experiment]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase())
    );
  });
  const score = (m: Media) =>
    sort === "latest"
      ? Date.parse(m.post.publishedAt)
      : sort === "gain"
        ? (gain(m, 1) ?? -Infinity)
        : (latest(m)?.[sort as keyof typeof metricNames] ?? -Infinity);
  const items = [...matched].sort((a, b) => score(b) - score(a));
  const checked = items.filter((m) => selected.includes(m.post.id));
  const current = items.find((m) => m.post.id === focus) ?? items[0];
  const deltaDays = (Date.parse(to) - Date.parse(from)) / day + 1;
  const previous = data.accounts
    .filter((a) => {
      if (!valid) return false;
      const shifted = date(Date.parse(a.at) + deltaDays * day);
      return shifted >= from && shifted <= to && a.views != null;
    })
    .at(-1);
  const rising = items
    .filter((m) => gain(m, 1) != null)
    .sort((a, b) => gain(b, 1)! - gain(a, 1)!)
    .slice(0, 5);
  function rows(list: Media[], pick: boolean) {
    return (
      <div className="overflow-x-auto">
        <table className="instagram-media w-full whitespace-nowrap text-right text-label">
          <thead>
            <tr className="text-ink-3">
              <th className="text-left">게시물 · 한국 시간</th>
              {[...labels, "최근 1시간", "최근 3시간"].map((v) => (
                <th key={v} className="px-3 py-3">
                  {v}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.map((m) => {
              const id = m.post.id,
                p = latest(m),
                flag = pick && checked.includes(m);
              return (
                <tr
                  key={id}
                  className={"border-t border-line " + (flag ? "bg-chip" : "")}
                >
                  <td className="py-3 text-left">
                    <div className="flex items-center gap-2">
                      {pick && (
                        <input
                          type="checkbox"
                          aria-label={title(m) + " 비교"}
                          checked={flag}
                          disabled={!flag && checked.length >= 5}
                          onChange={() =>
                            choose([
                              ...checked
                                .map((c) => c.post.id)
                                .filter((k) => k !== id),
                              ...(flag ? [] : [id]),
                            ])
                          }
                        />
                      )}
                      <Thumbnail media={m} />
                      <button
                        onClick={() => {
                          open(id);
                          if (tab === 0) {
                            setType("");
                            setSlug("");
                            search("");
                          }
                          go(1);
                          choose([id]);
                        }}
                        className="max-w-44 text-left sm:max-w-64"
                      >
                        <span className="block truncate font-bold text-brand-600">
                          {title(m)}
                        </span>
                        <span className={note}>
                          {kind(m)} · {when(m)}
                        </span>
                        <span className="block truncate text-ink-3">
                          {
                            games.find((g) => g.slug === notes.get(id)?.slug)
                              ?.title
                          }
                        </span>
                      </button>
                    </div>
                  </td>
                  {keys.map((k) => (
                    <td key={k} data-label={metricNames[k]} className="px-3">
                      {fmt(p?.[k])}
                    </td>
                  ))}
                  {[1, 3].map((h) => (
                    <td
                      className="px-3 font-bold text-brand-600"
                      data-label={"최근 " + h + "시간"}
                      key={h}
                    >
                      {fmt(gain(m, h))}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }
  return (
    <div className="flex min-w-0 flex-col gap-4 tabular-nums">
      <div className="flex items-center justify-between"><Link href="/admin/dashboard" className={link}>
        <ArrowLeft size={16} />
        대시보드
      </Link><Link className={link} href="/admin/dashboard/youtube">유튜브 분석 →</Link></div>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-title-1">마케팅 분석</h1>
          <p className="mt-1 text-body-s text-ink-3">
            Instagram · @{data.username}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span role="status" className={note}>
            <span
              className={
                data.status === "ready" && !stale
                  ? "text-emerald-700"
                  : "text-orange-700"
              }
            >
              ● {stale ? "수집 지연 · " : ""}
              {states[data.status]}
            </span>{" "}
            {last && kst(last.at).slice(5, 16) + " KST"}
          </span>
          <button
            className={control}
            disabled={pending}
            aria-label="통계 새로고침"
            onClick={() => refresh(() => router.refresh())}
          >
            <RefreshCw className={pending ? "animate-spin" : ""} size={16} />
          </button>
          <button
            className={control}
            onClick={() => exportRows(items)}
            disabled={!items.length}
          >
            <Download size={16} />
            CSV
          </button>
        </div>
      </header>
      <div className="flex flex-wrap items-center gap-2">
        {[
          [1, "오늘"],
          [0, "어제"],
          [7, "7일"],
          [30, "30일"],
          [90, "90일"],
        ].map(([n, l]) => {
          const start = date(now - (n === 0 ? 1 : Number(n) - 1) * day),
            end = n === 0 ? start : today;
          return (
            <button
              key={n}
              className={
                control +
                " aria-pressed:border-primary aria-pressed:text-brand-600"
              }
              aria-pressed={start === from && end === to}
              onClick={() => {
                setFrom(start);
                setTo(end);
              }}
            >
              {l}
            </button>
          );
        })}
        <div className="flex max-w-full items-center gap-1">
          <input
            type="date"
            className={control + " min-w-0 shrink"}
            aria-label="시작일"
            min={first}
            max={today}
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
          –
          <input
            type="date"
            className={control + " min-w-0 shrink"}
            aria-label="종료일"
            min={first}
            max={today}
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>
      </div>
      <nav
        aria-label="마케팅 분석"
        className="flex justify-between gap-1 whitespace-nowrap border-b border-line sm:justify-start sm:gap-5"
      >
        {tabs.map((t, i) => (
          <button
            className={
              "border-b-[3px] pb-3 text-label-l font-bold " +
              (i === tab
                ? "border-primary text-brand-600"
                : "border-transparent text-ink-3")
            }
            aria-pressed={i === tab}
            key={t}
            aria-label={t}
            onClick={() => go(i)}
          >
            <span className="sm:hidden">
              {["개요", "게시물", "업로드", "유입·전환", "실험"][i]}
            </span>
            <span className="hidden sm:inline">{t}</span>
          </button>
        ))}
      </nav>
      {!valid ? (
        <Empty>최근 90일 범위 안에서 시작일과 종료일을 확인하세요.</Empty>
      ) : (
        <>
          {tab === 0 && (
            <>
              <Numbers
                rows={[
                  [
                    "팔로워",
                    fmt(latestAccount?.followers),
                    accounts.length > 1
                      ? "기간 내 " +
                        difference(
                          latestAccount?.followers,
                          accounts[0].followers,
                        )
                      : "변화 수집 중",
                  ],
                  ["게시물", fmt(latestAccount?.posts), "계정 전체"],
                  [
                    "조회",
                    fmt(metrics?.views),
                    "이전 값 대비 " +
                      difference(metrics?.views, previous?.views),
                  ],
                  [
                    "도달",
                    fmt(metrics?.reach),
                    "이전 값 대비 " +
                      difference(metrics?.reach, previous?.reach),
                  ],
                  ["프로필 방문", fmt(metrics?.profileViews)],
                  ["반응", fmt(metrics?.interactions)],
                  ["기간 내 게시", fmt(matched.length)],
                  [
                    "릴스",
                    fmt(matched.filter((m) => kind(m) === "릴스").length),
                  ],
                ]}
              />
              <p className={note}>
                조회·도달·방문·반응은 선택 기간 내 마지막 Meta 기본 기간
                수치예요
                {metrics ? " (" + kst(metrics.at).slice(5, 16) + ")" : ""}. 이전
                값은 직전 같은 일수의 마지막 관측값이에요.
              </p>
              <Numbers
                rows={(["likes", "comments", "saved", "shares"] as const).map(
                  (k) => [
                    metricNames[k],
                    fmt(
                      matched.length &&
                        matched.every((m) => latest(m)?.[k] != null)
                        ? matched.reduce(
                            (sum, m) => sum + (latest(m)?.[k] ?? 0),
                            0,
                          )
                        : null,
                    ),
                    "기간 내 게시물 누적",
                  ],
                )}
              />
              <AccountChart accounts={accounts} media={matched} />
              <Card>
                <Heading
                  title="최근 1시간 조회 증가 순"
                  sub="각 게시물의 마지막 수집 시점 기준 · 1시간 전후 10분 이내 기록이 있는 게시물만 표시해요."
                />
                {rising.length ? (
                  rows(rising, false)
                ) : (
                  <Empty>한 시간 간격의 관측값이 쌓이면 순위를 보여줘요.</Empty>
                )}
              </Card>
            </>
          )}
          {tab !== 0 && tab !== 3 && (
            <div className="flex flex-wrap gap-2">
              <select
                className={control}
                aria-label="유형"
                value={type}
                onChange={(e) => setType(e.target.value)}
              >
                <option value="">전체 유형</option>
                {Array.from(new Set(data.media.map(kind))).map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
              <select
                className={control + " max-w-full"}
                aria-label="게임별"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
              >
                <option value="">전체 게임</option>
                <GameOptions games={games} />
              </select>
              <input
                className={control + " min-w-0 max-w-full"}
                value={query}
                placeholder="캡션, 태그, 실험 검색"
                onChange={(e) => search(e.target.value)}
              />
            </div>
          )}
          {tab === 3 && (
            <Conversion key={from + to} from={from} to={to} plan={plan} />
          )}
          {tab === 2 && <Heatmap items={items} />}
          {(tab === 1 || tab === 0 || tab === 4) && (
            <Card>
              <Heading
                title={
                  tab === 4
                    ? "실험별 게시물"
                    : "기간 내 게시물 · " + items.length + "개"
                }
                sub={
                  tab === 1
                    ? "최대 5개까지 체크하면 아래 그래프에서 비교할 수 있어요. 제목을 누르면 해당 게시물만 선택해요."
                    : tab === 4
                      ? "게시물을 눌러 아래에서 기록을 수정하세요."
                      : "게시일 기준 · 각 게시물의 최신 누적값이에요. 제목을 누르면 상세 분석이 열려요."
                }
              >
                <select
                  aria-label="정렬"
                  className={control}
                  value={sort}
                  onChange={(e) => order(e.target.value)}
                >
                  <option value="latest">최신순</option>
                  <option value="gain">1시간 증가순</option>
                  {keys.map((k) => (
                    <option key={k} value={k}>
                      {metricNames[k]}순
                    </option>
                  ))}
                </select>
              </Heading>
              {tab === 4 && items.length > 1 && (
                <div>
                  <button
                    className={control}
                    onClick={() => {
                      choose(items.slice(0, 5).map((m) => m.post.id));
                      open(items[0].post.id);
                      go(1);
                    }}
                  >
                    목록 상위 {Math.min(items.length, 5)}개 비교
                  </button>
                </div>
              )}
              {tab === 4 ? (
                items.map((m) => {
                  const n = notes.get(m.post.id);
                  return (
                    <button
                      key={m.post.id}
                      className="grid gap-1 border-t border-line pt-3 text-left text-body-s"
                      onClick={() => open(m.post.id)}
                    >
                      <b className="text-brand-600">
                        {n?.experiment || "미등록"} · {n?.variant} {title(m)}
                      </b>
                      <span>{n?.tags}</span>
                      <span>{n?.hypothesis}</span>
                      <span>{n?.outcome}</span>
                    </button>
                  );
                })
              ) : items.length ? (
                rows(items, tab === 1)
              ) : (
                <Empty>해당 기간에 게시한 콘텐츠가 없어요.</Empty>
              )}
            </Card>
          )}
          {current && tab === 1 && (
            <Compare items={checked.length ? checked : [current]} now={now} />
          )}
          {current && [1, 3, 4].includes(tab) && (
            <>
              <select
                aria-label="분석 게시물"
                className={control + " w-full"}
                value={current.post.id}
                onChange={(e) => {
                  open(e.target.value);
                  choose([e.target.value]);
                }}
              >
                {items.map((m) => (
                  <option key={m.post.id} value={m.post.id}>
                    {when(m)} · {title(m)}
                  </option>
                ))}
              </select>
              {tab === 1 && <PostDetail m={current} now={now} />}
              <Editor
                key={tab + current.post.id}
                media={current}
                games={games}
                plan={plan}
                campaign={tab === 3}
              />
              {tab !== 4 && (
                <Impact
                  key={current.post.id}
                  media={current}
                  slug={notes.get(current.post.id)?.slug}
                />
              )}
            </>
          )}
          {!current && [3, 4].includes(tab) && (
            <Empty>게시물이 있는 기간을 선택하세요.</Empty>
          )}
        </>
      )}
    </div>
  );
}
