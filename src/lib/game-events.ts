export const eventKinds = ["READY", "START", "COMPLETE", "SHARE"] as const;
type Kind = typeof eventKinds[number];

export function reportEvent(slug: string, kind: Kind, eventId = crypto.randomUUID()) {
  void fetch(`/api/tests/${encodeURIComponent(slug)}/events`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind, eventId }), keepalive: true,
  }).catch(() => {}); // 통계 실패로 게임 진행이나 공유를 막지 않는다.
}

/** 프레임마다 별도 판을 관리한다. 결과 다시 보기와 메시지 중복은 완료로 세지 않는다. */
export function gameEvents(send: (kind: Kind, id: ReturnType<typeof crypto.randomUUID>) => void) {
  let play: ReturnType<typeof crypto.randomUUID> | undefined;
  return (message: unknown) => {
    if (!message || typeof message !== "object" || !("type" in message) ||
        message.type !== "wibble:metric" || !("kind" in message)) return;
    switch (message.kind) {
      case "READY":
        play = undefined;
        send("READY", crypto.randomUUID());
        break;
      case "START":
        play = crypto.randomUUID();
        send("START", play);
        break;
      case "COMPLETE":
        if (play) send("COMPLETE", play);
        play = undefined;
        break;
      case "SHARE":
        send("SHARE", crypto.randomUUID());
        break;
    }
  };
}
