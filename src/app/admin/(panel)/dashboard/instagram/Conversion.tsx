"use client";
import { useState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Card,
  Heading,
  Empty,
  control,
  note,
} from "@/components/admin/growth/Shared";
import type { Funnel, Media, Interval, Plan } from "@/lib/admin/instagram";
import { fmt, rate, title } from "./Charts";
import { traffic, compare, save } from "./actions";
type Game = { slug: string; title: string };
export function GameOptions({ games }: { games: Game[] }) {
  return (
    <>
      {games.map((g) => (
        <option key={g.slug} value={g.slug}>
          {g.title}
        </option>
      ))}
    </>
  );
}
export function Editor({
  media,
  plan,
  games,
  campaign = false,
}: {
  media: Media;
  plan: Plan;
  games: Game[];
  campaign?: boolean;
}) {
  const router = useRouter(),
    [busy, start] = useTransition(),
    [status, set] = useState("");
  const existing = plan.notes.find((n) => n.mediaId === media.post.id);
  const fields = campaign
    ? ([
        ["name", "캠페인 이름", 100],
        ["placement", "게재 위치", 40],
        ["code", "링크 코드 · 영문 소문자, 숫자, 하이픈", 48],
      ] as const)
    : ([
        ["tags", "태그 · 주제, 도입부, 영상 길이, 행동 유도", 240],
        ["experiment", "실험 이름", 100],
        ["variant", "비교 그룹", 40],
        ["hypothesis", "가설과 핵심 지표", 500],
        ["outcome", "결과와 다음 실험", 500],
      ] as const);
  return (
    <Card>
      <Heading
        title={campaign ? "추적 링크 만들기" : "게임 연결 · 실험 기록"}
        sub={title(media)}
      />
      <form
        className="grid gap-3 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          const input = {
            ...Object.fromEntries(new FormData(e.currentTarget)),
            mediaId: media.post.id,
          };
          start(async () => {
            try {
              const res = await save(input, campaign);
              if (res.ok) {
                set("저장했어요.");
                router.refresh();
              } else set(res.message);
            } catch {
              set("저장하지 못했어요. 입력값과 연결 상태를 확인하세요.");
            }
          });
        }}
      >
        <label className="grid min-w-0 gap-1 text-label">
          게임
          <select
            name="slug"
            defaultValue={existing?.slug ?? ""}
            className={control + " min-w-0"}
          >
            <option value="">{campaign ? "위블 홈" : "연결 안 함"}</option>
            <GameOptions games={games} />
          </select>
        </label>
        {fields.map(([key, label, max]) => (
          <label key={key} className="grid min-w-0 gap-1 text-label">
            {label}
            <input
              name={key}
              required={campaign}
              maxLength={max}
              pattern={key === "code" ? "[a-z0-9\\-]{3,48}" : undefined}
              className={control + " min-w-0 w-full"}
              defaultValue={existing?.[key as keyof typeof existing] ?? ""}
            />
          </label>
        ))}
        <div className="flex items-center gap-3 sm:col-span-2">
          <button
            disabled={busy}
            className="rounded-md bg-primary px-4 py-2 text-label font-bold text-white"
          >
            {campaign ? "링크 생성" : "기록 저장"}
          </button>
          <span role="status" className={note}>
            {status}
          </span>
        </div>
      </form>
    </Card>
  );
}
function Steps({ data }: { data?: Funnel["instagram"][number] }) {
  const counts = [
    data?.sessions ?? 0,
    data?.started ?? 0,
    data?.finished ?? 0,
    data?.shared ?? 0,
  ];
  return (
    <div className="grid gap-2">
      {["유입 세션", "게임 시작", "게임 완료", "결과 공유"].map((name, i) => (
        <div
          key={name}
          className="grid grid-cols-[5rem_1fr_4rem_4rem] items-center text-right text-label"
        >
          <span className="text-left">{name}</span>
          <div className="h-3 overflow-hidden rounded bg-chip">
            <div
              className="h-full rounded bg-primary"
              style={{
                width:
                  rate(counts[i], counts[0]) === "—"
                    ? "0"
                    : rate(counts[i], counts[0]),
              }}
            />
          </div>
          <b>{fmt(counts[i])}</b>
          <span>{i ? rate(counts[i], counts[i - 1]) : ""}</span>
        </div>
      ))}
    </div>
  );
}
export function Conversion({
  from,
  to,
  plan,
}: {
  from: string;
  to: string;
  plan: Plan;
}) {
  const [results, set] = useState<Funnel | null>(),
    [copy, setCopy] = useState("");
  useEffect(() => {
    let active = true;
    traffic(from, to)
      .then((v) => {
        if (active) set(v);
      })
      .catch(() => {
        if (active) set(null);
      });
    return () => {
      active = false;
    };
  }, [from, to]);
  if (!results)
    return (
      <Empty>
        {results === null
          ? "유입 정보를 가져오지 못했어요."
          : "유입 정보를 불러오는 중이에요."}
      </Empty>
    );
  return (
    <>
      <Card>
        <Heading
          title="인스타그램 유입 세션"
          sub="첫 유입 출처가 Instagram인 세션이에요. 전환율은 직전 단계 대비이며 공유 링크 유입은 제외해요."
        />
        <Steps data={results.instagram[0]} />
      </Card>
      <Card>
        <Heading
          title="추적 링크별 성과"
          sub="링크로 시작한 새 세션만 집계해요. 인스타그램 출처 통계와 중복될 수 있어요. 공통 링크는 게시물별 기여를 확정할 수 없어요."
        />
        {!plan.campaigns.length && (
          <Empty>아래에서 첫 캠페인을 만들어 보세요.</Empty>
        )}
        {plan.campaigns.map((c) => {
          const url =
            "https://wibble.guru/" +
            (c.slug ? "t/" + c.slug : "") +
            "?ig=" +
            c.code;
          return (
            <div className="grid gap-3 border-t border-line pt-3" key={c.code}>
              <b>
                {c.name} · {c.placement}
              </b>
              <div className="flex flex-wrap items-center gap-2">
                <span className="break-all text-body-s">{url}</span>
                <button
                  className={control}
                  onClick={() =>
                    navigator.clipboard
                      .writeText(url)
                      .then(() => setCopy(c.code))
                      .catch(() => setCopy(""))
                  }
                >
                  {copy === c.code ? "복사 완료" : "복사"}
                </button>
              </div>
              <Steps
                data={results.campaigns.find((row) => row.source === c.code)}
              />
            </div>
          );
        })}
      </Card>
    </>
  );
}
export function Impact({ media, slug, source = "INSTAGRAM" }: { media: {post:{publishedAt:string}}; slug?: string; source?: "INSTAGRAM" | "YOUTUBE" }) {
  const [hours, setHours] = useState(3),
    [offset, setOffset] = useState(0);
  const [result, set] = useState<Awaited<ReturnType<typeof compare>> | null>(),
    [busy, start] = useTransition();
  const values = (v: Interval) => {
    const games = v.games.filter((g) => !slug || g.slug === slug);
    return [
      v.totals.visitors,
      v.totals.newVisitors,
      v.sources.find((s) => s.source === source)?.sessions ?? 0,
      games.reduce((a, b) => a + b.starts, 0),
      games.reduce((a, b) => a + b.completions, 0),
      v.confirmed
        .filter((g) => !slug || g.slug === slug)
        .reduce((a, b) => a + b.shares, 0),
    ];
  };
  return (
    <Card>
      <Heading
        title="게시 전후 위블 변화"
        sub="방문자와 채널 유입은 사이트 전체 기준이에요. 게시 후 동시에 발생한 변화를 보여 주며 인과관계를 의미하지 않아요."
      />
      <div className="flex flex-wrap gap-2">
        <select
          className={control}
          disabled={busy}
          aria-label="관찰 기간"
          value={hours}
          onChange={(e) => {
            if (+e.target.value > 24 && offset === 1) setOffset(0);
            setHours(+e.target.value);
            set(undefined);
          }}
        >
          {[1, 3, 6, 12, 24, 72].map((h) => (
            <option key={h} value={h}>
              {h}시간
            </option>
          ))}
        </select>
        <select
          disabled={busy}
          className={control}
          aria-label="이전 기간"
          value={offset}
          onChange={(e) => {
            setOffset(+e.target.value);
            set(undefined);
          }}
        >
          {[
            [0, "게시 직전"],
            [1, "전날 같은 시간"],
            [7, "전주 같은 시간"],
            [28, "지난 4주 동시간 평균"],
          ].map(([n, label]) => (
            <option key={n} value={n} disabled={n === 1 && hours > 24}>
              {label}
            </option>
          ))}
        </select>
        <button
          className={control}
          disabled={busy}
          onClick={() =>
            start(async () => {
              try {
                set(await compare(media.post.publishedAt, hours, offset));
              } catch {
                set(null);
              }
            })
          }
        >
          {busy ? "조회 중" : "비교 조회"}
        </button>
      </div>
      {result === null && (
        <Empty>
          비교 기간을 확인하세요. 방문 집계 시작 이전은 조회할 수 없어요.
        </Empty>
      )}
      {result && (
        <>
          <p className={note}>
            게시 후 {fmt(result.duration / 60000)}분과 같은 길이의 구간 · 플레이
            집계 {slug || "전체 게임"}
          </p>
          <table className="text-right text-label">
            <thead>
              <tr>
                <th />
                <th>비교 기준</th>
                <th>게시 후</th>
                <th>증감</th>
              </tr>
            </thead>
            <tbody>
              {[
                "방문자",
                "신규 방문자",
                source === "INSTAGRAM" ? "인스타 유입" : "유튜브 유입",
                "게임 시작",
                "게임 완료",
                "공유 성공",
              ].map((label, i) => {
                const a =
                    result.before.reduce((s, r) => s + values(r)[i], 0) /
                    result.before.length,
                  b = values(result.after)[i];
                return (
                  <tr className="border-t border-line" key={label}>
                    <th className="py-3 text-left">{label}</th>
                    <td>{fmt(a)}</td>
                    <td>{fmt(b)}</td>
                    <td>
                      {b > a ? "+" : ""}
                      {fmt(b - a)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </>
      )}
    </Card>
  );
}
