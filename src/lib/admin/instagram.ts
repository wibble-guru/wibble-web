import { z } from "zod";
const n = z.int().nonnegative().nullable(),
  at = z.iso.datetime(),
  slug = z.string().regex(/^[a-z0-9_-]{0,64}$/i),
  mediaId = z.string().regex(/^\d+$/);
const point = z.object({
  at,
  views: n,
  reach: n,
  likes: n,
  comments: n,
  saved: n,
  shares: n,
  interactions: n,
  averageMs: n,
  watchMs: n,
});
export const instagramReport = z.object({
  username: z.literal("wibble.guru"),
  status: z.string(),
  measuredAt: at,
  accounts: z.array(
    z.object({
      at,
      followers: n,
      posts: n,
      views: n,
      reach: n,
      profileViews: n,
      interactions: n,
    }),
  ),
  media: z.array(
    z.object({
      post: z.object({
        id: mediaId,
        publishedAt: at,
        kind: z.string(),
        caption: z.string(),
        permalink: z
          .string()
          .regex(
            /^https:\/\/www\.instagram\.com\/(p|reel|tv)\/[A-Za-z0-9_-]+\/?$/,
          ),
        thumbnail: z.string().nullable().optional(),
      }),
      history: z.array(point),
    }),
  ),
});
export const noteSchema = z.object({
  mediaId,
  slug,
  tags: z.string().max(240),
  experiment: z.string().max(100),
  variant: z.string().max(40),
  hypothesis: z.string().max(500),
  outcome: z.string().max(500),
});
export const campaignSchema = z.object({
  mediaId,
  slug,
  name: z.string().trim().min(1).max(100),
  code: z.string().regex(/^[a-z0-9-]{3,48}$/),
  placement: z.string().min(1).max(40),
});
export const planSchema = z.object({
  campaigns: campaignSchema.array(),
  notes: noteSchema.array(),
});
const source = z.object({ source: z.string(), sessions: z.number() });
const funnel = source
  .extend({ started: z.number(), finished: z.number(), shared: z.number() })
  .array();
export const funnelSchema = z.object({ instagram: funnel, campaigns: funnel });
export const intervalSchema = z.object({
  totals: z.object({
    visitors: z.number(),
    newVisitors: z.number(),
    sessions: z.number(),
  }),
  games: z.array(
    z.object({ slug: z.string(), starts: z.number(), completions: z.number() }),
  ),
  sources: source.array(),
  confirmed: z.array(z.object({ slug: z.string(), shares: z.number() })),
});
export type IG = z.infer<typeof instagramReport>;
export type Media = IG["media"][number];
export type Point = z.infer<typeof point>;
export type Plan = z.infer<typeof planSchema>;
export type Funnel = z.infer<typeof funnelSchema>;
export type Interval = z.infer<typeof intervalSchema>;
