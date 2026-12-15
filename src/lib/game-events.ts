export const eventKinds = ["READY", "START", "STEP", "ANSWER", "COMPLETE", "SHARE", "COPY", "KAKAO"] as const;
export type EventKind = typeof eventKinds[number];
export type Detail = {
  step?: number; option?: number; correct?: boolean; resultCode?: string; elapsedMs?: number;
  playId?: string; refCode?: string; channel?: "DEVICE" | "INSTAGRAM";
};
type Emit = (kind: EventKind, eventId: string, detail: Detail) => void;

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(value);
}

function elapsed(now: number, start: number) {
  const ms = Math.round(now - start);
  return ms >= 0 && ms <= 86_400_000 ? ms : undefined;
}

/** 프레임마다 한 판을 관리한다. 이전 문제로 돌아와도 도달 및 최초 응답은 한 번만 센다. */
export function gameEvents(send: Emit, clock = () => performance.now()) {
  let play: string | undefined;
  let finished: string | undefined;
  let start = 0;
  const reached = new Map<number, number>();
  const answered = new Set<number>();

  return (message: unknown) => {
    if (!message || typeof message !== "object" || !("type" in message) || message.type !== "wibble:metric") return;
    const { kind, step, option, correct, resultCode, refCode } = message as Record<string, unknown>;
    switch (kind) {
      case "READY":
        play = finished = undefined;
        send(kind, crypto.randomUUID(), {});
        break;
      case "START":
        play = crypto.randomUUID();
        finished = undefined;
        reached.clear();
        answered.clear();
        start = clock();
        send(kind, play, {});
        break;
      case "STEP":
      case "ANSWER": {
        if (!play || typeof step !== "number" || !Number.isInteger(step) || step < 1 || step > 500) return;
        if (kind === "STEP") {
          if (reached.has(step)) return;
          reached.set(step, clock());
          send(kind, play, { step });
          return;
        }
        const since = reached.get(step);
        if (since === undefined || answered.has(step)) return;
        const choice = typeof option === "number" && Number.isInteger(option) && option > 0 && option <= 200 ? option : undefined;
        const graded = typeof correct === "boolean" ? correct : undefined;
        if (choice === undefined && graded === undefined) return;
        answered.add(step);
        send(kind, play, { step, option: choice, correct: graded, elapsedMs: elapsed(clock(), since) });
        break;
      }
      case "COMPLETE": {
        if (!play) return;
        const code = typeof resultCode === "string"
          ? resultCode.replace(/[^가-힣a-zA-Z0-9 .·_+%()/-]/g, "").replace(/^[^가-힣a-zA-Z0-9]+/, "").slice(0,60).trim()
          : "";
        send(kind, play, { elapsedMs: elapsed(clock(), start), resultCode: code || undefined });
        finished = play;
        play = undefined;
        break;
      }
      case "COPY":
      case "SHARE": {
        if (kind === "COPY" && !isUuid(refCode)) return;
        send(kind, crypto.randomUUID(), { playId: finished, refCode: isUuid(refCode) ? refCode : undefined });
        break;
      }
    }
  };
}
