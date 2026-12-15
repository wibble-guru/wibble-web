import { Suspense } from "react";
import { Logo } from "@/components/Logo";
import { previewDestination } from "@/lib/preview";
import { COPYRIGHT_YEAR, SITE_NAME } from "@/lib/site";

type Props = { gamePath?: string; searchParams: Promise<Record<string, string | string[] | undefined>> };

export function EntryGate({ searchParams, gamePath }: Props) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col items-center justify-between gap-8 px-6 pb-[max(28px,env(safe-area-inset-bottom))] pt-[max(40px,env(safe-area-inset-top))] text-center">
      <header><Logo className="h-[30px] md:h-[38px]" priority /></header>
      <main className="flex w-full max-w-[352px] flex-col items-center">
        <picture>
          <source media="(min-width: 768px)" srcSet="/wibble-gate-pc.svg" width={203} height={203} />
          <img src="/wibble-gate-mobile.svg" alt="" width={152} height={152} className="size-[136px] md:size-[176px]" />
        </picture>
        <h1 className="mt-4 text-title-2 font-extrabold md:text-title-1">위블은 지금 준비 중이에요</h1>
        <p className="mt-2 text-body text-ink-2">초대받으셨다면 입장 코드를 입력해 주세요.</p>
        <Suspense fallback={<div className="h-44" />}>
          <EntryForm searchParams={searchParams} gamePath={gamePath} />
        </Suspense>
      </main>
      <footer className="text-caption text-ink-3">© {COPYRIGHT_YEAR} {SITE_NAME}</footer>
    </div>
  );
}

async function EntryForm({ searchParams, gamePath }: Props) {
  const params = await searchParams;
  const { error } = params;
  const tracking = new URLSearchParams();
  for (const key of ["via", "shareCode"]) {
    const value = params[key];
    if (typeof value === "string" && /^[a-f0-9-]{36}$/i.test(value)) tracking.set(key, value);
  }
  const next = gamePath ? gamePath + (tracking.size ? "?" + tracking : "") : params.next;
  const message = error === "limited" ? "시도 횟수를 초과했어요. 15분 후 다시 시도해 주세요."
    : error === "invalid" ? "코드가 맞지 않아요. 다시 입력해 주세요."
    : error === "unavailable" ? "지금은 코드를 확인할 수 없어요. 잠시 후 다시 시도해 주세요." : null;
  return (
    <form method="post" action="/access/enter" className="mt-7 flex w-full flex-col gap-3">
      <input type="hidden" name="next" value={previewDestination(next)} />
      <label htmlFor="code" className="sr-only">입장 코드</label>
      <input id="code" name="code" type="password" inputMode="numeric" autoComplete="one-time-code"
        required maxLength={32} placeholder="입장 코드" aria-describedby={message ? "error" : undefined}
        aria-invalid={error === "invalid"}
        className="h-14 w-full rounded-lg border border-brand-100 bg-surface px-4 text-center text-title-3 tracking-[0.25em] placeholder:text-body placeholder:tracking-normal placeholder:text-ink-3 focus-visible:outline-2 focus-visible:outline-primary" />
      {message && <p id="error" role="alert" className="text-label text-[#ab334f]">{message}</p>}
      <button type="submit" className="h-14 cursor-pointer rounded-lg bg-primary text-subtitle-s text-white hover:bg-brand-600 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand-300">
        입장하기
      </button>
    </form>
  );
}
