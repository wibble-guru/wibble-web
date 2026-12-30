"use client";
import { useState } from "react";
import {
  CartesianGrid,
  LineChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  ReferenceLine,
} from "recharts";
import {
  Card,
  Heading,
  Empty,
  control,
  note,
  Segments,
} from "@/components/admin/growth/Shared";
import { kst } from "@/lib/admin/dashboard";
import type { IG, Media } from "@/lib/admin/instagram";
import { elapsed, checkpoint, median } from "@/lib/admin/instagram-metrics";
export const fmt = (n?: number | null) =>
  n == null ? "—" : n.toLocaleString("ko-KR", { maximumFractionDigits: 1 });
export const rate = (n?: number | null, d?: number | null) =>
  n == null || !d ? "—" : fmt((n * 100) / d) + "%";
export const kind = (m: Media) =>
  ({
    REELS: "릴스",
    IMAGE: "이미지",
    CAROUSEL_ALBUM: "카드뉴스",
    VIDEO: "동영상",
  })[m.post.kind] ?? "기타";
export const title = (m: Media) =>
  m.post.caption.split("\n")[0].slice(0, 32) ||
  kind(m) + " " + kst(m.post.publishedAt).slice(5, 16);
const colors = ["#2563eb", "#0d9488", "#ea580c", "#9333ea", "#be185d"];
export const metricNames = {
  views: "조회",
  reach: "도달",
  likes: "좋아요",
  comments: "댓글",
  shares: "공유",
  saved: "저장",
  interactions: "반응",
};
type Metric = keyof typeof metricNames;
function MetricSelect({
  value,
  onChange,
}: {
  value: Metric;
  onChange: (v: Metric) => void;
}) {
  return (
    <select
      className={control}
      aria-label="분석 지표"
      value={value}
      onChange={(e) => onChange(e.target.value as Metric)}
    >
      {Object.entries(metricNames).map(([key, name]) => (
        <option key={key} value={key}>
          {name}
        </option>
      ))}
    </select>
  );
}
const grid = (
  <CartesianGrid vertical={false} stroke="#e4edf7" strokeDasharray="3 3" />
);
const y = (
  <YAxis
    width={48}
    fontSize={11}
    tickLine={false}
    axisLine={false}
    allowDecimals={false}
    tickFormatter={fmt}
  />
);
export function AccountChart({
  accounts,
  media,
}: {
  accounts: IG["accounts"];
  media: Media[];
}) {
  const labels = {
    followers: "팔로워",
    views: "조회",
    reach: "도달",
    profileViews: "프로필 방문",
    interactions: "반응",
  };
  const [key, set] = useState<keyof typeof labels>("followers");
  const values = accounts
    .filter((a) => a[key] != null)
    .map((a) => ({ time: Date.parse(a.at), value: a[key] }));
  const date = (n: number) => kst(new Date(n).toISOString()).slice(5, 16);
  return (
    <Card>
      <Heading
        title="채널 추이"
        sub="한국 시각 기준 수집값 · 세로선은 게시 시점이에요. Meta 기본 기간의 수치는 합산하지 않아요."
      >
        <select
          aria-label="채널 지표"
          className={control}
          value={key}
          onChange={(e) => set(e.target.value as keyof typeof labels)}
        >
          {Object.entries(labels).map(([k, n]) => (
            <option key={k} value={k}>
              {n}
            </option>
          ))}
        </select>
      </Heading>
      {values.length < 2 ? (
        <Empty>수집값이 두 개 이상 쌓이면 추이가 표시돼요.</Empty>
      ) : (
        <ResponsiveContainer width="100%" height={240}>
          <LineChart margin={{ right: 34, top: 10 }} data={values}>
            {grid}
            {y}
            <XAxis
              type="number"
              domain={["dataMin", "dataMax"]}
              dataKey="time"
              tickFormatter={date}
              fontSize={11}
              minTickGap={40}
            />
            <Tooltip labelFormatter={(n) => date(Number(n))} />
            {media.map((m) => (
              <ReferenceLine
                key={m.post.id}
                x={Date.parse(m.post.publishedAt)}
                stroke="#a1adc2"
                strokeDasharray="3 4"
              />
            ))}
            <Line
              name={labels[key]}
              dataKey="value"
              stroke={colors[0]}
              strokeWidth={2.5}
              dot={values.length < 30}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </Card>
  );
}
const time = (minutes: number) =>
  minutes < 60 ? fmt(minutes) + "분" : fmt(minutes / 60) + "시간";
export function Compare({ items, now }: { items: Media[]; now: number }) {
  const [metric, set] = useState<Metric>("views"),
    [mode, change] = useState("total"),
    [max, setMax] = useState(24);
  const lines = items.map((m, i) => ({
    ...m,
    color: colors[i],
    rows: m.history
      .map((p, j) => {
        const v = p[metric],
          prev = m.history[j - 1]?.[metric];
        return {
          minute: Math.round(elapsed(m, p) * 10) / 10,
          [m.post.id]:
            mode === "total" ? v : v == null || prev == null ? null : v - prev,
        };
      })
      .filter((row) => row.minute <= max * 60),
  }));
  return (
    <Card>
      <Heading
        title="게시 후 성장 비교"
        sub="각 게시 시각을 0분으로 맞췄어요. 증감은 직전 관측값과의 차이로 수집 간격에 따라 달라요."
      >
        <div className="flex flex-wrap gap-2">
          <MetricSelect value={metric} onChange={set} />
          <select
            aria-label="성장 비교 범위"
            className={control}
            value={max}
            onChange={(e) => setMax(+e.target.value)}
          >
            {[6, 24, 72, 168, 2160].map((h) => (
              <option key={h} value={h}>
                {h >= 24 ? h / 24 + "일" : h + "시간"}
              </option>
            ))}
          </select>
        </div>
      </Heading>
      <div>
        <Segments
          items={[
            ["total", "누적"],
            ["delta", "구간별 증감"],
          ]}
          selected={mode}
          change={change}
          label="비교 기준"
        />
      </div>
      {lines.map((m) => (
        <div
          className="text-label font-bold"
          key={m.post.id}
          style={{ color: m.color }}
        >
          ● {title(m)} · {kst(m.post.publishedAt).slice(5, 16)}
        </div>
      ))}
      {lines.some((m) => m.rows.some((r) => r[m.post.id] != null)) ? (
        <ResponsiveContainer width="100%" height={260}>
          <LineChart margin={{ right: 24, top: 10 }}>
            {grid}
            {y}
            <XAxis
              type="number"
              dataKey="minute"
              domain={[0, max * 60]}
              tickFormatter={time}
              fontSize={11}
              minTickGap={25}
            />
            <Tooltip labelFormatter={(v) => time(Number(v))} />
            {lines.map((m) => (
              <Line
                data={m.rows}
                dataKey={m.post.id}
                name={title(m)}
                key={m.post.id}
                stroke={m.color}
                strokeWidth={2.5}
                dot={{ r: 2 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      ) : (
        <Empty>선택한 구간에 기록이 없어요. 기간을 늘려 보세요.</Empty>
      )}
      {items.length === 1 && (
        <details>
          <summary className="cursor-pointer text-label font-bold text-brand-600">
            실제 관측 기록 · 최근 50개
          </summary>
          <div className="mt-3 overflow-auto max-h-72">
            <table className="w-full text-right text-label whitespace-nowrap">
              <thead>
                <tr>
                  {[
                    "관측 KST",
                    "경과",
                    "조회",
                    "증감",
                    "좋아요",
                    "댓글",
                    "공유",
                    "저장",
                  ].map((k) => (
                    <th key={k} className="px-2 py-2">
                      {k}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items[0].history
                  .map((p, i, rows) => {
                    const prev = rows[i - 1]?.views;
                    const delta =
                      prev == null || p.views == null ? null : p.views - prev;
                    return (
                      <tr key={p.at} className="border-t border-line">
                        {[
                          kst(p.at).slice(5, 16),
                          time(elapsed(items[0], p)),
                          fmt(p.views),
                          delta != null && delta > 0
                            ? "+" + fmt(delta)
                            : fmt(delta),
                          fmt(p.likes),
                          fmt(p.comments),
                          fmt(p.shares),
                          fmt(p.saved),
                        ].map((v, k) => (
                          <td key={k} className="px-2 py-2">
                            {v}
                          </td>
                        ))}
                      </tr>
                    );
                  })
                  .slice(-50)
                  .reverse()}
              </tbody>
            </table>
          </div>
        </details>
      )}
      <div className="overflow-auto">
        <table className="w-full text-right text-label whitespace-nowrap">
          <thead>
            <tr>
              <th className="text-left">누적 {metricNames[metric]}</th>
              {items.map((m) => (
                <th key={m.post.id} className="px-3">
                  {title(m).slice(0, 16)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[10, 30, 60, 180, 360, 720, 1440, 4320].map((t) => (
              <tr key={t} className="border-t border-line">
                <th className="py-3 text-left">{time(t)}</th>
                {items.map((m) => {
                  const p = checkpoint(m, t);
                  return (
                    <td
                      key={m.post.id}
                      className="px-3"
                      title={p ? kst(p.at) : undefined}
                    >
                      {p
                        ? fmt(p[metric])
                        : m.history[0] && elapsed(m, m.history[0]) > t
                          ? "수집 전"
                          : now < Date.parse(m.post.publishedAt) + t * 60000
                            ? "대기"
                            : "—"}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className={note}>
        목표 시점 이후 첫 기록을 써요. 허용 오차는 3시간 미만 6분, 24시간 미만
        20분, 이후 65분이에요. 아직 도달하지 않은 시점은 대기, 누락된 값은 —로
        표시해요.
      </p>
    </Card>
  );
}
export function Heatmap({ items }: { items: Media[] }) {
  const [hours, setHours] = useState(24),
    [metric, set] = useState<Metric>("views");
  const cells = Array.from({ length: 168 }, () => [] as number[]);
  for (const m of items) {
    const date = new Date(Date.parse(m.post.publishedAt) + 9 * 3600000),
      v = checkpoint(m, hours * 60)?.[metric];
    if (v != null)
      cells[date.getUTCHours() * 7 + ((date.getUTCDay() + 6) % 7)].push(v);
  }
  const values = cells.map(median),
    max = Math.max(1, ...values.map((v) => v ?? 0));
  return (
    <Card>
      <Heading
        title="요일과 게시 시간"
        sub="같은 경과 시점의 중앙값과 게시물 수예요. 한 칸에 3건 미만이면 색을 입히지 않아요."
      >
        <div className="flex gap-2">
          <MetricSelect value={metric} onChange={set} />
          <select
            aria-label="게시 후 시점"
            className={control}
            value={hours}
            onChange={(e) => setHours(+e.target.value)}
          >
            {[1, 3, 6, 24, 72].map((h) => (
              <option value={h} key={h}>
                +{h}시간
              </option>
            ))}
          </select>
        </div>
      </Heading>
      {!values.some((v) => v != null) ? (
        <Empty>해당 시점에 수집한 게시물이 없어요.</Empty>
      ) : (
        <div className="overflow-auto">
          <div className="grid min-w-[550px] grid-cols-8 gap-1 text-center text-label">
            {["KST", ..."월화수목금토일"].map((d) => (
              <b key={d}>{d}</b>
            ))}
            {Array.from({ length: 24 }, (_, h) => (
              <div className="contents" key={h}>
                <b className="py-2">{h}시</b>
                {values.slice(h * 7, h * 7 + 7).map((v, i) => {
                  const n = cells[h * 7 + i].length;
                  return (
                    <div
                      key={i}
                      className="rounded-md bg-chip py-2"
                      style={
                        n >= 3
                          ? {
                              background:
                                "rgba(60,136,255," +
                                (0.12 + (0.5 * (v ?? 0)) / max) +
                                ")",
                            }
                          : {}
                      }
                    >
                      {v == null ? "·" : fmt(v) + " / " + n + "건"}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
