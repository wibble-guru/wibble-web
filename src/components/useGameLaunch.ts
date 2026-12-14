"use client";

import { useEffect, type RefObject } from "react";
import { isLaunchTicket, launchSlug, requestedGame } from "@/lib/game-launch";

/** 지정된 게임 프레임에서 요청할 때만 발급한다. 입장 쿠키와 실행권을 iframe 주소에 넣지 않는다. */
export function useGameLaunch(ref: RefObject<HTMLIFrameElement | null>, origin: string | null) {
  useEffect(() => {
    if (!origin || !launchSlug(origin)) return;
    const target = origin;
    const controller = new AbortController();
    let pending = false;

    async function onLaunch(event: MessageEvent) {
      const frame = ref.current?.contentWindow;
      if (!frame || pending || !requestedGame(event, frame, target)) return;
      pending = true;
      try {
        const response = await fetch("/api/game-launch", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ origin: target }),
          signal: controller.signal,
          cache: "no-store",
        });
        if (response.status === 401) {
          window.location.reload();
          return;
        }
        const ticket = response.ok ? (await response.json()).ticket : null;
        if (!isLaunchTicket(ticket)) throw new Error("실행권을 발급할 수 없어요.");
        if (frame === ref.current?.contentWindow) frame.postMessage({ type: "wibble:launch", ticket }, target);
      } catch {
        if (!controller.signal.aborted) frame.postMessage({ type: "wibble:launch-error" }, target);
      } finally {
        pending = false;
      }
    }
    window.addEventListener("message", onLaunch);
    return () => {
      controller.abort();
      window.removeEventListener("message", onLaunch);
    };
  }, [ref, origin]);
}
