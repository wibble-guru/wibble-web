"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Download, RefreshCw, ExternalLink } from "lucide-react";
import {
  ResponsiveContainer,
  CartesianGrid,
  XAxis,
  YAxis,
  Line,
  LineChart,
  Tooltip,
} from "recharts";
import {
  Card,
  Heading,
  Empty,
  Segments,
  control,
  link,
  note,
  downloadCsv,
} from "@/components/admin/growth/Shared";
import { kst } from "@/lib/admin/dashboard";
import { csv } from "@/lib/admin/instagram-metrics";
import {
  milestone,
  recent,
  type YouTube,
  type Video,
} from "@/lib/admin/youtube";
import { Impact } from "../instagram/Conversion";

const iso = (s: number) => new Date(s * 1000).toISOString();
const time = (s: number) => kst(iso(s)).slice(5, 16);
const fmt = (n?: number | null) =>
  n == null ? "—" : n.toLocaleString("ko-KR", { maximumFractionDigits: 1 });
const diff = (n?: number | null) =>
  n != null && n > 0 ? "+" + fmt(n) : fmt(n);
const elapsed = (s: number) =>
  Math.floor(s / 3600) + "시간 " + Math.floor((s % 3600) / 60) + "분";
const states: Record<string, string> = {
  ready: "수집 정상",
  partial: "상세 통계 지연",
  auth: "Google 재인증 필요",
  denied: "권한 또는 할당량 확인",
  limited: "호출 한도 도달",
  error: "수집 오류",
};
function Stats({ items }: { items: [string, string][] }) {
  return (
    <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
      {items.map(([label, value]) => (
        <div key={label} className="rounded-lg bg-[#f6f9fd] px-4 py-3">
          <p className={note}>{label}</p>
          <p className="mt-1 text-subtitle font-bold sm:text-title-2">
            {value}
          </p>
        </div>
      ))}
    </div>
  );
}
function save(data: YouTube) {
  downloadCsv(
    csv([
      [
        "영상 ID",
        "영상명",
        "게시 시각 KST",
        "관측 시각 KST",
        "경과 초",
        "조회",
        "좋아요",
        "댓글",
      ],
      ...data.videos.flatMap((v) =>
        v.history.map(([t, ...counts]) => [
          v.id,
          v.title,
          kst(iso(v.published)),
          kst(iso(t)),
          t - v.published,
          ...counts,
        ]),
      ),
    ]),
    "youtube",
  );
}
const checkpoints = [10, 30, 60, 180, 360, 720, 1440];
function VideoGrowth({
  video: v,
  detail,
}: {
  video: Video;
  detail: YouTube["detail"];
}) {
  const [metric, setMetric] = useState<1 | 2 | 3>(1);
  const last = v.history.at(-1)!;
  const metrics = ["", "조회", "좋아요", "댓글"];
  const info = detail?.videos.find((x) => x.video === v.id);
  const rows = v.history.map((p) => ({
    age: p[0] - v.published,
    value: p[metric],
  }));
  return (
    <>
      <Card>
        <Heading
          title={v.title}
          sub={
            time(v.published) +
            " KST 게시 · 게시 후 " +
            elapsed(last[0] - v.published) +
            " 경과"
          }
        >
          <a
            href={"https://www.youtube.com/watch?v=" + v.id}
            target="_blank"
            rel="noreferrer"
            className={link}
          >
            YouTube에서 보기 <ExternalLink size={14} />
          </a>
        </Heading>
        <Stats
          items={[
            ["누적 조회", fmt(last[1])],
            ["최근 1시간 조회 증감", diff(recent(v, 1))],
            ["좋아요", fmt(last[2])],
            ["댓글", fmt(last[3])],
          ]}
        />
        <Heading
          title="게시 후 성장 추이"
          sub={
            "첫 관측은 게시 후 " +
            elapsed(rows[0].age) +
            "이에요. 수집 전 구간은 추정하지 않아요."
          }
        >
          <Segments
            label="영상 지표"
            items={
              [
                [1, "조회"],
                [2, "좋아요"],
                [3, "댓글"],
              ] as const
            }
            selected={metric}
            change={setMetric}
          />
        </Heading>
        {rows.some((r) => r.value != null) ? (
          <div className="h-56 min-w-0 text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={rows}
                margin={{ left: 0, right: 32, top: 12, bottom: 6 }}
              >
                <CartesianGrid vertical={false} stroke="#e3eaf4" />
                <XAxis
                  type="number"
                  dataKey="age"
                  domain={["dataMin", "dataMax"]}
                  tickFormatter={(x) => Math.floor(x / 60) + "분"}
                  ticks={
                    rows.length < 4
                      ? [rows[0].age, rows[rows.length - 1].age].filter(
                          (x, i) => i === 0 || x - rows[0].age >= 60,
                        )
                      : undefined
                  }
                  minTickGap={32}
                  tickLine={false}
                />
                <YAxis
                  width={58}
                  domain={["auto", "auto"]}
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={fmt}
                />
                <Tooltip
                  labelFormatter={(x) => "게시 후 " + elapsed(Number(x))}
                />
                <Line
                  type="linear"
                  name={metrics[metric]}
                  dataKey="value"
                  stroke="#2563eb"
                  strokeWidth={2.5}
                  dot={rows.length < 30}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <Empty>선택한 지표가 제공되지 않았어요.</Empty>
        )}
        <div className="grid grid-cols-4 gap-2 md:grid-cols-7">
          {checkpoints.map((m) => (
            <div
              key={m}
              className="rounded-md border border-line px-1 py-3 text-center"
            >
              <p className={note}>{m < 60 ? m + "분" : m / 60 + "시간"}</p>
              <b>{fmt(milestone(v, m))}</b>
            </div>
          ))}
        </div>
        <p className={note}>
          게시 후 각 시점부터 6분 이내 처음 관측한 누적 조회수예요. 기록이
          없으면 —로 표시해요.
        </p>
      </Card>
      <Card>
        <Heading
          title="영상 시청 분석"
          sub={
            detail
              ? detail.start +
                " ~ " +
                detail.end +
                " · YouTube Analytics 기준 (미국 태평양 시각)"
              : "YouTube Analytics"
          }
        />
        {info ? (
          <Stats
            items={[
              ["시청 시간", fmt(info.estimatedMinutesWatched) + "분"],
              ["평균 시청", fmt(info.averageViewDuration) + "초"],
              ["평균 조회율", fmt(info.averageViewPercentage) + "%"],
              ["공유", fmt(info.shares)],
              ["구독자 증가", fmt(info.subscribersGained)],
              ["구독자 감소", fmt(info.subscribersLost)],
            ]}
          />
        ) : (
          <Empty>
            집계 대기 · YouTube가 영상별 보고서를 제공하면 표시돼요.
          </Empty>
        )}
      </Card>
      <Impact
        media={{ post: { publishedAt: iso(v.published) } }}
        source="YOUTUBE"
      />
    </>
  );
}
export default function Channel({
  data,
  stale,
}: {
  data: YouTube;
  stale: boolean;
}) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [selected, select] = useState("");
  const [sort, setSort] = useState("recent");
  const [tab, change] = useState<"videos" | "analytics">("videos");
  const latest = data.channel.at(-1);
  const videos = [...data.videos];
  if (sort === "views")
    videos.sort(
      (a, b) => (b.history.at(-1)?.[1] ?? -1) - (a.history.at(-1)?.[1] ?? -1),
    );
  const video = videos.find((v) => v.id === selected) ?? videos[0];
  const traffic = data.traffic[0];
  const days = data.detail?.days ?? [];
  return (
    <div className="flex min-w-0 flex-col gap-4 tabular-nums">
      <div className="flex items-center justify-between">
        <Link href="/admin/dashboard" className={link}>
          <ArrowLeft size={16} />
          대시보드
        </Link>
        <Link href="/admin/dashboard/instagram" className={link}>
          인스타그램 분석 →
        </Link>
      </div>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-title-1">유튜브 분석</h1>
          <p className={note}>YouTube · @wibble-guru</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span role="status" className={note + " max-sm:w-full"}>
            <span
              className={
                !stale && data.status === "ready"
                  ? "text-emerald-700"
                  : "text-orange-700"
              }
            >
              ● {stale ? "수집 지연 · " : ""}
              {states[data.status]}
            </span>{" "}
            {time(data.at)} KST
          </span>
          <button
            className={control}
            disabled={busy}
            onClick={() => start(() => router.refresh())}
          >
            <RefreshCw size={15} />
            통계 새로고침
          </button>
          <button className={control} onClick={() => save(data)}>
            <Download size={15} />
            CSV
          </button>
        </div>
      </header>
      <Card>
        <Heading
          title="채널 현황"
          sub="5분 간격 수집 · 채널 누적 조회는 영상별 조회보다 늦게 반영될 수 있어요."
        />
        <Stats
          items={[
            ["구독자", fmt(latest?.[1])],
            ["공개 영상", fmt(latest?.[3])],
            ["채널 누적 조회", fmt(latest?.[2])],
            ["최근 7일 위블 유입", fmt(traffic?.sessions ?? 0)],
          ]}
        />
      </Card>
      <Segments
        label="유튜브 분석 항목"
        selected={tab}
        change={change}
        items={
          [
            ["videos", "영상 분석"],
            ["analytics", "채널 추이 · 유입"],
          ] as const
        }
      />
      {tab === "videos" ? (
        <>
          <Card>
            <Heading
              title="영상별 성과"
              sub="최근 업로드 50개 중 공개 영상 · 제목을 선택하면 아래에서 성장 추이를 볼 수 있어요."
            >
              <select
                className={control}
                aria-label="영상 정렬"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="recent">최신순</option>
                <option value="views">조회순</option>
              </select>
            </Heading>
            {videos.length ? (
              <div className="max-h-80 overflow-auto">
                <div className="grid gap-2 sm:hidden">
                  {videos.map((v) => (
                    <button
                      key={v.id}
                      aria-pressed={video.id === v.id}
                      onClick={() => select(v.id)}
                      className="min-w-0 rounded-lg border border-line p-3 text-left aria-pressed:border-brand-300 aria-pressed:bg-[#eff6ff]"
                    >
                      <span className="block truncate text-label font-bold text-brand-600">
                        {v.title}
                      </span>
                      <span className={note}>
                        {time(v.published)} · 조회 {fmt(v.history.at(-1)?.[1])}
                      </span>
                      <span className={"block " + note}>
                        1시간 {diff(recent(v, 1))} · 3시간 {diff(recent(v, 3))}{" "}
                        · 좋아요 {fmt(v.history.at(-1)?.[2])} · 댓글{" "}
                        {fmt(v.history.at(-1)?.[3])}
                      </span>
                    </button>
                  ))}
                </div>
                <table className="hidden w-full whitespace-nowrap text-right text-label sm:table">
                  <thead>
                    <tr>
                      {[
                        "영상 · KST",
                        "조회",
                        "1시간 증감",
                        "3시간 증감",
                        "좋아요",
                        "댓글",
                      ].map((x, i) => (
                        <th
                          className={
                            "px-3 py-2 " + (i === 0 ? "text-left" : "")
                          }
                          key={x}
                        >
                          {x}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {videos.map((v) => (
                      <tr
                        key={v.id}
                        className={
                          "border-t border-line " +
                          (video.id === v.id ? "bg-[#eff6ff]" : "")
                        }
                      >
                        <td className="px-3 py-3 text-left">
                          <button
                            aria-pressed={video.id === v.id}
                            className="block max-w-52 truncate font-bold text-brand-600 sm:max-w-xs"
                            onClick={() => select(v.id)}
                          >
                            {v.title}
                          </button>
                          <p className={note}>{time(v.published)}</p>
                        </td>
                        {[
                          fmt(v.history.at(-1)?.[1]),
                          diff(recent(v, 1)),
                          diff(recent(v, 3)),
                          fmt(v.history.at(-1)?.[2]),
                          fmt(v.history.at(-1)?.[3]),
                        ].map((n, i) => (
                          <td className="px-3" key={i}>
                            {n}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty>공개 영상이 없어요.</Empty>
            )}
          </Card>
          {video && (
            <VideoGrowth key={video.id} video={video} detail={data.detail} />
          )}
        </>
      ) : (
        <>
          <Card>
            <Heading
              title="유튜브에서 위블로"
              sub="최근 7일 · 한국 시각 기준 첫 유입 경로가 유튜브인 세션만 집계해요. 특정 영상의 전환으로 단정할 수 없어요."
            />
            <Stats
              items={[
                ["유입 세션", fmt(traffic?.sessions ?? 0)],
                ["게임 시작", fmt(traffic?.started ?? 0)],
                ["게임 완료", fmt(traffic?.finished ?? 0)],
                ["결과 공유", fmt(traffic?.shared ?? 0)],
              ]}
            />
          </Card>
          <Card>
            <Heading
              title="구독자 추이"
              sub="한국 시각 기준 수집한 구독자 수"
            />
            <div className="h-48 text-xs">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.channel.map(([t, n]) => ({ t, n }))}>
                  <XAxis dataKey="t" tickFormatter={time} minTickGap={32} />
                  <YAxis allowDecimals={false} width={40} />
                  <Tooltip labelFormatter={(x) => time(Number(x))} />
                  <Line
                    dataKey="n"
                    name="구독자"
                    stroke="#2563eb"
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card>
            <Heading
              title="일별 시청 통계"
              sub="최근 28일 · 미국 태평양 시각 · YouTube Analytics가 제공한 날짜만 표시해요."
            />
            {days.length ? (
              <div className="overflow-auto">
                <table className="w-full whitespace-nowrap text-right text-label">
                  <thead>
                    <tr>
                      {[
                        "날짜",
                        "조회",
                        "시청 시간(분)",
                        "평균 시청(초)",
                        "평균 조회율",
                        "구독 순증",
                        "공유",
                      ].map((x) => (
                        <th className="p-2" key={x}>
                          {x}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {days
                      .slice()
                      .reverse()
                      .map((r) => (
                        <tr key={r.day} className="border-t border-line">
                          {[
                            r.day,
                            fmt(r.views),
                            fmt(r.estimatedMinutesWatched),
                            fmt(r.averageViewDuration),
                            fmt(r.averageViewPercentage) + "%",
                            diff(r.subscribersGained - r.subscribersLost),
                            fmt(r.shares),
                          ].map((x, i) => (
                            <td key={i} className="p-2">
                              {x}
                            </td>
                          ))}
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty>집계 대기 · 매시간 상세 통계를 확인해요.</Empty>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
