import { z } from "zod";
import { dashboardSchema } from "./dashboard";

const n = z.int().nonnegative();
const day = z.iso.date();
const slug = z.string();
const channel = z.string();
const audience = z.object({
  visitors: n, newVisitors: n, sessions: n, playingSessions: n, multiGameSessions: n, sessionGames: n,
  dau: n, wau: n, mau: n,
});

export const periodSchema = z.object({ from: day, to: day }).refine(p => p.from <= p.to);

export const growthSchema = dashboardSchema.extend({
  openedAt: z.iso.datetime(), measuredAt: z.iso.datetime(), trackingSince: z.iso.datetime().nullable(),
  identityFrom: day, from: day, to: day, priorFrom: day.nullable(), priorTo: day.nullable(),
  catalog: z.array(z.object({
    slug, categories: z.string(), publishedAt: z.string().nullable(), firstEntry: z.string().nullable(),
    connectedAt: z.string().nullable(), firstDay: n, firstWeek: n,
  })),
  funnels: z.array(z.object({
    slug, day, device: z.enum(["MOBILE", "DESKTOP"]), details: n, entries: n, started: n, finished: n, shared: n,
    plays: n, completedPlays: n, sharedPlays: n, timedPlays: n, elapsedMs: n,
  })),
  steps: z.array(z.object({
    slug, step: n, optionNo: n.nullable(), correct: z.boolean().nullable(),
    reached: n, timed: n, elapsedMs: n, lastUnfinished: n,
  })),
  results: z.array(z.object({ slug, resultCode: z.string().nullable(), completed: n, shared: n })),
  referrals: z.array(z.object({ slug, channel, sessions: n, started: n, finished: n, shared: n })),
  shares: z.array(z.object({ slug, channel, actions: n, confirmed: n })),
  audience: audience.nullable(), priorAudience: audience.nullable(),
  dailyVisitors: z.array(z.object({ day, visitors: n, newVisitors: n })),
  trafficSources: z.array(z.object({
    source: z.string(), visitors: n.nullish(), playingVisitors: n.nullish(), sessions: n, started: n, finished: n, shared: n,
  })).default([]),
  recommendations: z.object({
    cards: z.array(z.object({
      source: slug, target: slug, placement: z.enum(["RESULT", "DETAIL"]),
      impressions: n, clicks: n, starts: n, finishes: n, repeats: n,
    })),
    paths: z.array(z.object({ source: slug, target: slug.nullable(), plays: n, sessions: n })),
    players: z.object({ plays: n, players: n }),
  }).nullish(),
  paths: z.array(z.object({ source: slug, destination: slug, sessions: n })),
  retention: z.object({ eligibleD1: n, returnedD1: n, eligibleD7: n, returnedD7: n }).nullable(),
});

export type GrowthData = z.infer<typeof growthSchema>;
export type FunnelRow = GrowthData["funnels"][number];
