"use client";

import { useId } from "react";
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatCount, type series } from "@/lib/admin/dashboard";

type Points = ReturnType<typeof series>;
const shortDate = (date: string) => date.slice(5).replace("-", ".");
const blue = "#1f73cc";
const grey = "#93a6c2";

function PointInfo({ point, compare }: { point: Points[number]; compare: boolean }) {
  return (
    <div role="status" className="rounded-lg border border-line bg-surface p-3 text-label tabular-nums shadow-sm">
      <div className="flex justify-between gap-4 text-primary">{point.date}<b>{formatCount(point.current)}</b></div>
      {compare && <div className="mt-1 flex justify-between gap-4 text-ink-2">{point.prior}<b>{formatCount(point.previous)}</b></div>}
    </div>
  );
}

export function DashboardChart({ points, compare, label }: { points: Points; compare: boolean; label: string }) {
  const gradient = useId();
  const dots = points.length <= 35;
  const previous = compare && points.some(p => p.previous !== null);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-subtitle">일별 {label}</h2>
        <div className="flex items-center gap-3 text-label-s text-ink-2">
          <span className="inline-flex items-center gap-1.5"><span className="w-5 border-t-[3px] border-primary" />선택 기간</span>
          {previous && <span className="inline-flex items-center gap-1.5"><span className="w-5 border-t-2 border-dashed border-slate-400" />직전 {points.length}일</span>}
        </div>
      </div>
      <div className="h-[216px] min-w-0 text-caption text-ink-3 sm:h-[248px]">
        {points.every(p => p.current === null) ? (
          <p className="grid h-full place-items-center text-body-s">이 기간에는 수집된 기록이 없어요.</p>
        ) : (
          <ResponsiveContainer width="100%" height="100%" minWidth={0} initialDimension={{ width: 500, height: 250 }}>
            <ComposedChart data={points} margin={{ top: 16, right: 22, bottom: 0, left: 0 }} title={label}>
              <defs>
                <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#8ec5f7" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="#8ec5f7" stopOpacity={0.04} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="#dce7f5" strokeDasharray="5 4" />
              <XAxis dataKey="date" tickFormatter={shortDate} tickLine={false} axisLine={{ stroke: "#ccd9e9" }}
                padding={{ left: 8, right: 4 }} tickMargin={9} interval="preserveStartEnd" minTickGap={12} />
              <YAxis width="auto" tickFormatter={formatCount} tickLine={false} axisLine={false} allowDecimals={false}
                domain={[0, (max: number) => Math.max(4, Math.ceil(max / 4) * 4)]} />
              <Tooltip isAnimationActive={false} filterNull={false} cursor={{ stroke: "#8ec5f7", strokeDasharray: "4 3" }}
                content={({ active, activeIndex }) => {
                  const point = points[Number(activeIndex)];
                  return active && point ? <PointInfo point={point} compare={previous} /> : null;
                }} />
              <Area dataKey="current" stroke={blue} strokeWidth={3} fill={"url(#" + gradient + ")"} isAnimationActive={false}
                dot={dots ? { r: points.length === 1 ? 6 : 4, fill: "white", strokeWidth: 2.5 } : false} activeDot={{ r: 6 }} />
              {previous && <Line dataKey="previous" stroke={grey} strokeWidth={2} strokeDasharray="6 5" isAnimationActive={false}
                dot={dots ? { r: 3.5, fill: "white", strokeWidth: 2, strokeDasharray: "none" } : false} activeDot={{ r: 5 }} />}
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>
    </>
  );
}
