import { eventKinds } from "@/lib/game-events";
import { z } from "zod";
import { ApiRequestError, apiPost, request as apiRequest } from "@/lib/api/client";
import { isValidId } from "@/lib/ids";

/*
 * 테스트 화면의 방문·게임 실행 기록을 Wibble API로 전달한다.
 * 브라우저에서 API를 바로 부르면 CORS로 막히므로 이 사이트 서버를 거친다.
 *   POST /api/tests/{slug}/views   { entryId }          → POST /api/psychology-tests/{slug}/views
 *   POST /api/tests/{slug}/starts  { entryId, playId }  → POST /api/psychology-tests/{slug}/starts
 * entryId·playId는 브라우저가 만든 UUID. 같은 값으로 재시도해도 서버가 한 번만 센다.
 */
const eventBody = z.strictObject({
    kind: z.enum(eventKinds), eventId: z.uuid(), entryId: z.uuidv4().optional(),
    playId: z.uuidv4().optional(), refCode: z.uuidv4().optional(),
    channel: z.enum(["DEVICE", "INSTAGRAM"]).optional(),
    step: z.int().min(1).max(500).optional(), option: z.int().min(1).max(200).optional(),
    correct: z.boolean().optional(), elapsedMs: z.int().min(0).max(86_400_000).optional(),
    resultCode: z.string().regex(/^[가-힣a-zA-Z0-9][가-힣a-zA-Z0-9 .·_+%()/-]{0,59}$/).optional(),
  });

const BODIES = {
  "share-links": z.object({ channel: z.literal("kakao") }),
  events: eventBody,
  steps: z.array(eventBody.extend({
    kind: z.enum(["STEP", "ANSWER"]), entryId: z.uuidv4(), step: z.int().min(1).max(500),
  })).min(1).max(20),
  views: z.object({ entryId: z.uuid(), shareCode: z.uuid().optional() }),
  starts: z.object({ entryId: z.uuid(), playId: z.uuid() }),
} as const;

const isEvent = (value: string): value is keyof typeof BODIES => Object.hasOwn(BODIES, value);

export async function POST(request: Request, ctx: RouteContext<"/api/tests/[slug]/[event]">) {
  const { slug, event } = await ctx.params;
  if (!isValidId(slug) || !isEvent(event)) return new Response(null, { status: 404 });

  const metric = event === "events" || event === "steps";
  if (metric && !request.headers.get("content-type")?.startsWith("application/json")) {
    return new Response(null, { status: 415 });
  }
  const parsed = BODIES[event].safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: z.prettifyError(parsed.error) }, { status: 400 });

  try {
    if (event === "share-links") {
      const res = await apiRequest(`/api/psychology-tests/${slug}/share-links`, { method: "POST", body: parsed.data });
      // 성공 웹훅이 설정되지 않아도 기존 카카오 공유는 그대로 동작한다.
      if (!res.ok) return new Response(null, { status: 204 });
      const code = z.object({ shareCode: z.uuid() }).parse(await res.json());
      return Response.json(code);
    }
    await apiPost(`/api/psychology-tests/${slug}/${event}`, parsed.data, metric);
    return new Response(null, { status: 204 });
  } catch (error) {
    const status = error instanceof ApiRequestError && error.status && error.status < 500 ? error.status : 502;
    return new Response(null, { status });
  }
}
