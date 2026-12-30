import { z } from "zod";
const count = z.int().nonnegative().nullable();
const point = z.tuple([z.int(), count, count, count]);
const metrics = z.object({
  views: z.number(),
  estimatedMinutesWatched: z.number(),
  averageViewDuration: z.number(),
  averageViewPercentage: z.number(),
  shares: z.number(),
  subscribersGained: z.number(),
  subscribersLost: z.number(),
});
export const youtubeReport = z.object({
  at: z.int(),
  status: z.string(),
  channel: point.array(),
  videos: z.array(
    z.object({
      id: z.string().regex(/^[a-zA-Z0-9_-]+$/),
      title: z.string(),
      published: z.int(),
      history: point.array().min(1),
    }),
  ),
  detail: z
    .object({
      start: z.string(),
      end: z.string(),
      at: z.int(),
      days: metrics.extend({ day: z.string() }).array(),
      videos: metrics.extend({ video: z.string() }).array(),
    })
    .nullable(),
  traffic: z
    .object({
      sessions: z.number(),
      started: z.number(),
      finished: z.number(),
      shared: z.number(),
    })
    .array(),
});
export type YouTube = z.infer<typeof youtubeReport>;
export type Video = YouTube["videos"][number];
export function milestone(v: Video, minutes: number) {
  const target = v.published + minutes * 60;
  return v.history.find(([t]) => t >= target && t <= target + 360)?.[1] ?? null;
}
export function recent(v: Video, hours: number) {
  const last = v.history.at(-1);
  if (!last || last[1] == null) return null;
  const target = last[0] - hours * 3600;
  const first = v.history
    .filter(([t]) => Math.abs(target - t) <= 360)
    .sort((a, b) => Math.abs(a[0] - target) - Math.abs(b[0] - target))[0];
  return first?.[1] == null ? null : last[1] - first[1];
}
