"use client";

import { refreshViews } from "@/lib/live-views";
import { sendYearResponse } from "@/lib/year-feedback";
import { gameEvents } from "@/lib/game-events";
import { flushSteps, kakaoReferral, optedOut, recordVisit, rememberResult, reportEvent } from "@/lib/analytics";
import { useGameLaunch } from "./useGameLaunch";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import type { Theme } from "@/lib/api/schemas";
import { cx } from "@/lib/format";
import { isGameMessage, type HostMessage } from "@/lib/game-bridge";
import { testPath } from "@/lib/site";
import { readResultContent, sharedResultPath } from "@/lib/shared-result";
import { launchSlug, reloadOnReturn } from "@/lib/game-launch";
import { GameShareDialog, type SharedGameResult } from "./GameShareDialog";
import { MaximizeIcon, MinimizeIcon, RestartIcon } from "./icons";

type Props = {
  slug: string;
  title: string;
  /** 아직 게임이 배포되지 않았으면 null → 준비 중 안내 */
  gameUrl: string | null;
  theme: Theme;
  shareImage: { url: string; width?: number; height?: number };
};

/**
 * 따로 호스팅된 게임을 iframe으로 띄우는 플레이어.
 * - 모바일: 화면 높이를 채움 / 데스크톱: 16:9 + 처음부터·전체화면 버튼
 * - 공포 테스트는 게임을 띄울 때 이어폰 안내를 2초 보여주고 스르르 사라짐
 * - 게임이 보낸 결과를 받아 결과 페이지로 이동 (서버에 저장하지 않고 이번 판의 playId + 쿼리로)
 * - 결과를 보낸 판은 이 화면으로 돌아오면(다시하기·뒤로 가기) 새로 시작
 * - 화면이 열리면 방문, 게임을 띄우면(처음부터 포함) 실행을 Wibble API에 기록
 */
export function GamePlayer({ slug, title, gameUrl, theme, shareImage }: Props) {
  const horror = theme === "horror";
  const compactExit = slug === "iq-test" || slug === "common-sense-quiz";
  const stageRef = useRef<HTMLDivElement>(null);
  const [runId, setRunId] = useState(0);
  const fullscreen = useFullscreen(stageRef);
  const recordStart = usePlayTracking(slug);

  // A post view must not start a WebGL context, request a ticket or count a play.
  const [opened, setOpened] = useState<string | null>(null);
  const waiting = slug === "heads-down" && gameUrl !== null && opened !== gameUrl;
  const canPlay = gameUrl !== null && !waiting;

  const restart = () => setRunId((n) => n + 1);

  // 로딩 화면이 실제 플레이어로 바뀌거나 캐시된 테스트가 다시 보일 때 이전 페이지의 스크롤을 남기지 않는다.
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [slug]);

  // 전체화면 버튼에 포커스가 남아 있으면 스페이스·엔터가 버튼을 다시 누르므로, 키 입력이 게임으로 가게 iframe에 포커스를 옮긴다.
  // 전환이 끝나길 기다리지 않는다 (전체화면 요청이 끝나지 않는 환경이 있고, 포커스는 전환 뒤에도 iframe에 남는다).
  const enterFullscreen = () => {
    fullscreen.enter();
    stageRef.current?.querySelector("iframe")?.focus();
  };

  // 결과 페이지에서 돌아오면 숨겨 두었던 이전 판 대신 새 판을 그린다.
  const restartOnShow = useRef(false);
  const markFinished = useCallback(() => {
    restartOnShow.current = true;
  }, []);
  useLayoutEffect(() => {
    if (restartOnShow.current) {
      restartOnShow.current = false;
      setRunId((n) => n + 1);
    }
    return () => {
      // 재방문할 때만 새 실행권과 기록을 받는다. 다른 게임은 기존 진행 상황을 유지한다.
      if (reloadOnReturn(slug) && location.pathname !== testPath(slug)) restartOnShow.current = true;
    };
  }, [slug]);

  return (
    <div className="flex flex-col gap-3">
      <div
        ref={stageRef}
        className={cx(
          "relative h-[calc(100dvh-76px)] min-h-[480px] overflow-hidden rounded-xl md:aspect-video md:h-auto md:min-h-0 md:rounded-2xl",
          slug === "constellation-post-office" && "post-office-stage",
          "[&:fullscreen]:h-screen [&:fullscreen]:w-screen [&:fullscreen]:rounded-none",
          horror ? "bg-horror" : "bg-brand-100",
        )}
      >
        {waiting && (
          <div className="absolute inset-0 grid place-content-center justify-items-center gap-5 bg-[#101a1b] px-6 text-center text-[#ece8d9]"
            style={{ backgroundImage: "radial-gradient(ellipse at 30% 15%, #293b3b, transparent 70%)" }}>
            <span className="text-sm tracking-[0.22em] opacity-75">2학년 3반 · 종례</span>
            <h2 className="max-w-md text-balance font-serif text-3xl font-bold leading-snug">{title}</h2>
            <p className="text-sm opacity-80">약 14~20분 · 이어폰과 가로 화면을 권장해요</p>
            <button type="button" onClick={() => setOpened(gameUrl)}
              className="mt-3 min-h-12 rounded-full bg-[#ece8d9] px-8 font-bold text-[#101a1b] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4">
              테스트 시작
            </button>
          </div>
        )}
        {/* 게임이 그려지기 전까지 보이는 안내. iframe이 위를 덮으므로 따로 숨길 필요가 없다. */}
        {canPlay && (
          <div aria-hidden className={cx("absolute inset-0 grid place-items-center text-label", horror ? "text-mist-3" : "text-ink-3")}>
            게임을 불러오는 중…
          </div>
        )}
        {canPlay && <GameFrame key={slug + ":" + runId} slug={slug} title={title} gameUrl={gameUrl} theme={theme} shareImage={shareImage} onStart={recordStart} onResult={markFinished} />}
        {gameUrl === null && (
          <div className={cx("absolute inset-0 grid place-content-center gap-2 px-6 text-center", horror ? "text-mist-3" : "text-ink-2")}>
            <span aria-hidden className="text-[48px] leading-none">🛠️</span>
            <p className="text-subtitle">게임을 준비하고 있어요</p>
            <p className="text-body-s">곧 플레이할 수 있어요. 조금만 기다려 주세요!</p>
          </div>
        )}
        {canPlay && horror && <EarphoneNotice />}
        {fullscreen.active && (
          <button type="button" onClick={fullscreen.exit} aria-label="전체화면 나가기" title="전체화면 나가기"
            className={cx(
              "absolute inline-flex h-10 items-center rounded-lg bg-ink/80 text-label-l font-bold text-white backdrop-blur hover:bg-ink",
              // 퀴즈 상단의 진행 표시와 결과 공유 버튼을 가리지 않는다.
              compactExit ? "right-3 top-3 w-10 justify-center" : "right-6 top-6 gap-1.5 pl-4 pr-[18px]",
            )}>
            <MinimizeIcon size={18} />{!compactExit && "전체화면 나가기"}
          </button>
        )}
      </div>

      <div className="hidden items-center justify-between md:flex">
        <p className="text-label-s text-ink-3">
          {fullscreen.supported && "전체화면에서는 ESC를 눌러 나올 수 있어요"}
        </p>
        <div className="flex gap-2">
          {slug !== "common-sense-quiz" && (
            <button type="button" onClick={restart} disabled={!canPlay}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-brand-50 pl-4 pr-[18px] text-label-l font-bold text-brand-600 hover:bg-brand-100 disabled:opacity-40">
              <RestartIcon size={18} /> 처음부터
            </button>
          )}
          {fullscreen.supported && (
            <button type="button" onClick={enterFullscreen} disabled={!canPlay}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary pl-4 pr-[18px] text-label-l font-bold text-white hover:bg-brand-600 disabled:opacity-40">
              <MaximizeIcon size={18} /> 전체화면
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- iframe + postMessage 연동 ---------- */

type FrameProps = Omit<Props, "gameUrl"> & { gameUrl: string; onStart: () => { playId: string; entryId: string }; onResult: () => void };

function GameFrame({ slug, title, gameUrl, theme, shareImage, onStart, onResult }: FrameProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [share, setShare] = useState<SharedGameResult | null>(null);
  useGameLaunch(iframeRef, new URL(gameUrl).origin);
  const router = useRouter();
  const playId = useRef<string | null>(null);

  const entryId = useRef<string | undefined>(undefined);
  const finishedYearPlay = useRef<string | null>(null);
  const recorder = useRef<ReturnType<typeof gameEvents> | null>(null);

  // 이 iframe이 뜬 것 = 게임 한 판 실행. (처음부터를 누르면 key가 바뀌어 새로 마운트된다)
  // 실행 기록에 쓴 playId가 이 판의 결과 공유 주소가 된다.
  useEffect(() => {
    if (playId.current) return;
    const frame = onStart();
    playId.current = frame.playId;
    entryId.current = frame.entryId;
  }, [onStart]);

  useEffect(() => {
    const gameOrigin = new URL(gameUrl, window.location.href).origin;
    const record = recorder.current ??= gameEvents((kind, id, detail) => {
      if (slug === "year-guess") {
        if (kind === "START" || kind === "READY") finishedYearPlay.current = null;
        if (kind === "COMPLETE") finishedYearPlay.current = id;
      }
      reportEvent(slug, kind, id, detail, entryId.current);
    });
    function onMessage(event: MessageEvent) {
      const frame = iframeRef.current?.contentWindow;
      if (!frame || event.source !== frame || event.origin !== gameOrigin) return;
      if (slug === "year-guess" && gameOrigin === "https://wibble-year-guess.vercel.app") {
        if (event.data?.type === "year:model") {
          void fetch("/api/year-guess", { signal: AbortSignal.timeout(5000) })
            .then(res => res.ok ? res.json() : {}).catch(() => ({}))
            .then(model => frame.postMessage({ type: "year:model", model, enabled: !optedOut() }, gameOrigin));
          return;
        }
        if (event.data?.type === "year:feedback") {
          const play = finishedYearPlay.current;
          const nonce = event.data.nonce;
          if (!play || typeof nonce !== "string" || nonce.length > 48) return;
          void sendYearResponse(play, event.data.response, optedOut).then(status => {
            frame.postMessage({ type: "year:receipt", nonce, status }, gameOrigin);
          });
          return;
        }
      }
      record(event.data);
      if (!isGameMessage(event.data)) return;
      if (event.data.type === "ready") {
        const init: HostMessage = { source: "psytest-host", type: "init", slug, theme, resultLink: true };
        frame.postMessage(init, gameOrigin);
      } else {
        const id = playId.current ?? crypto.randomUUID();
        const path = sharedResultPath(slug, id, event.data.resultId, event.data.result);
        if (event.data.type === "share-result") {
          if (slug !== "first-bite-exam" || launchSlug(gameOrigin) !== slug) return;
          const content = readResultContent(event.data.result);
          const poster = event.data.storyImage;
          setShare({
            url: new URL(path, window.location.origin).href,
            title: content.title ?? title,
            description: content.intro ?? title,
            storyImage: poster instanceof Blob && poster.type === "image/png" && poster.size > 0 && poster.size <= 2 * 1024 * 1024
              ? poster : undefined,
          });
          return;
        }
        if (event.data.type === "result-link") {
          const reply: HostMessage = {
            source: "psytest-host", type: "result-link", requestId: event.data.requestId,
            url: new URL(path, window.location.origin).href,
          };
          frame.postMessage(reply, gameOrigin);
          return;
        }
        rememberResult(slug, path);
        onResult();
        // 전체화면으로 끝낸 판이면 전체화면을 먼저 끝내고 결과 페이지로 간다
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {}).finally(() => router.push(path));
        } else {
          router.push(path);
        }
      }
    }
    window.addEventListener("message", onMessage);
    const onHidden = () => { if (document.visibilityState === "hidden") flushSteps(); };
    window.addEventListener("pagehide", flushSteps);
    document.addEventListener("visibilitychange", onHidden);
    return () => {
      window.removeEventListener("message", onMessage);
      window.removeEventListener("pagehide", flushSteps);
      document.removeEventListener("visibilitychange", onHidden);
      flushSteps();
    };
  }, [gameUrl, onResult, router, slug, theme, title]);

  return (
    <>
      <iframe
        ref={iframeRef}
        src={gameUrl}
        loading={reloadOnReturn(slug) ? "lazy" : undefined}
        title={`${title} 게임`}
        allow="autoplay; fullscreen; clipboard-write; web-share"
        className="absolute inset-0 size-full border-0"
      />
      {share && <GameShareDialog slug={slug} result={share} image={shareImage} onClose={() => setShare(null)} />}
    </>
  );
}

/* ---------- 방문·실행 기록 (src/app/api/tests/[slug]/[event]/route.ts) ---------- */

function postEvent(slug: string, event: "views" | "starts", body: Record<string, string>): Promise<boolean> {
  if (optedOut()) return Promise.resolve(false);
  return fetch(`/api/tests/${encodeURIComponent(slug)}/${event}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    keepalive: true,
  })
    .then((response): boolean | Promise<boolean> => {
      // 무효·만료된 공유 코드여도 기본 방문 집계는 유지한다.
      if (response.status === 404 && event === "views" && body.shareCode) {
        return postEvent(slug, event, { entryId: body.entryId });
      }
      // 방문 기록 도중 목록으로 돌아갔다면 이전 조회 응답을 교체한다.
      if (response.ok && event === "views") void refreshViews();
      return response.ok;
    })
    .catch(() => false);
}

/**
 * 화면이 열리면 방문(entryId)을 한 번 기록하고, 돌려준 함수가 불릴 때마다 실행(playId)을 기록한 뒤 같은 방문의 entryId와 실행용 playId를 돌려준다.
 * 실행은 방문 기록이 끝난 뒤에 보낸다 (서버가 entryId를 알아야 받아준다). 기록 실패는 화면에 영향을 주지 않는다.
 */
function usePlayTracking(slug: string) {
  const visit = useRef<{ slug: string; entryId: string; recorded: Promise<boolean> } | null>(null);

  const ensureVisit = useCallback(() => {
    if (visit.current?.slug !== slug) {
      const entryId = crypto.randomUUID();
      const shareCode = kakaoReferral();
      visit.current = { slug, entryId, recorded: postEvent(slug, "views", shareCode ? { entryId, shareCode } : { entryId }) };
      recordVisit("DETAIL", entryId, slug);
    }
    return visit.current;
  }, [slug]);

  useEffect(() => {
    ensureVisit();
    return () => {
      // Next가 숨겨 둔 플레이어를 다시 보여도 목록에서 재진입하면 새 방문이다.
      // 같은 화면의 효과 재실행과 결과에서 다시 하기는 한 방문으로 유지한다.
      const path = testPath(slug);
      if (location.pathname !== path && !location.pathname.startsWith(path + "/result/")) {
        visit.current = null;
      }
    };
  }, [ensureVisit, slug]);

  return useCallback(() => {
    const { entryId, recorded } = ensureVisit();
    const playId = crypto.randomUUID();
    void recorded.then((ok) => ok && postEvent(slug, "starts", { entryId, playId }));
    return { entryId, playId };
  }, [ensureVisit, slug]);
}

/* ---------- 이어폰 안내 ---------- */

const NOTICE_SHOW_MS = 2000;
const NOTICE_FADE_MS = 700;

/**
 * 게임 위에 2초 떠 있다가 어둠 속으로 스르르 사라지는 안내. 누르면 바로 사라진다. 게임은 뒤에서 그대로 불러온다.
 * 꺼질 듯한 형광등처럼 깜빡이고 글자가 가끔 붉게 어긋난다 (움직임 줄이기 설정이면 멈춘 채로 보여 준다).
 */
function EarphoneNotice() {
  const [stage, setStage] = useState<"show" | "fade" | "gone">("show");

  useEffect(() => {
    if (stage === "gone") return;
    const t = window.setTimeout(() => setStage(stage === "show" ? "fade" : "gone"), stage === "show" ? NOTICE_SHOW_MS : NOTICE_FADE_MS);
    return () => window.clearTimeout(t);
  }, [stage]);

  if (stage === "gone") return null;
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="earphone-notice-title" onClick={() => setStage("fade")}
      style={{
        transitionDuration: `${NOTICE_FADE_MS}ms`,
        backgroundImage:
          "radial-gradient(ellipse at center, transparent 0%, rgb(0 0 0 / 0.85) 75%), radial-gradient(circle at 50% 110%, rgb(201 54 63 / 0.22) 0%, transparent 55%)",
      }}
      className={cx(
        "absolute inset-0 z-50 grid place-items-center bg-night-950/95 px-6 text-center transition-opacity ease-in",
        stage === "fade" && "pointer-events-none opacity-0",
      )}>
      <div className="flex flex-col items-center gap-5 animate-notice-flicker motion-reduce:animate-none">
        <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round"
          className="size-12 text-mist-2 drop-shadow-[0_0_12px_rgb(201_54_63/0.45)]">
          <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
          <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
        </svg>
        <h2 id="earphone-notice-title" style={{ fontFamily: "var(--font-t-song-myung), serif" }}
          className="text-[26px] leading-tight tracking-[0.12em] text-mist animate-notice-glitch motion-reduce:animate-none md:text-[32px]">
          이어폰을 착용해 주세요
        </h2>
      </div>
    </div>
  );
}

/* ---------- 전체화면 ---------- */

function subscribeFullscreen(onChange: () => void) {
  document.addEventListener("fullscreenchange", onChange);
  return () => document.removeEventListener("fullscreenchange", onChange);
}
const noop = () => () => {};

function useFullscreen(ref: RefObject<HTMLElement | null>) {
  const supported = useSyncExternalStore(noop, () => document.fullscreenEnabled === true, () => false);
  const active = useSyncExternalStore(
    subscribeFullscreen,
    () => document.fullscreenElement !== null && document.fullscreenElement === ref.current,
    () => false,
  );
  const enter = useCallback(() => {
    ref.current?.requestFullscreen().catch(() => {});
  }, [ref]);
  const exit = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }, []);
  // 결과 페이지 등으로 떠나면 Next가 이 화면을 <Activity>로 숨겨 둘 뿐 지우지 않는다.
  // 그대로 두면 보이지 않는 무대가 전체화면 요소로 남아 새 페이지를 누를 수 없으므로, 숨겨질 때(이펙트 정리) 전체화면을 끝낸다.
  useEffect(() => {
    const el = ref.current;
    return () => {
      if (el && document.fullscreenElement === el) document.exitFullscreen().catch(() => {});
    };
  }, [ref]);
  return { supported, active, enter, exit };
}
