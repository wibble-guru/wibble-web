"use client";

import { X } from "lucide-react";
import { useId, useLayoutEffect, useRef, type ComponentProps } from "react";
import { ShareButtons } from "./ShareButtons";

type ShareProps = ComponentProps<typeof ShareButtons>;
export type SharedGameResult = Pick<ShareProps, "url" | "title" | "description" | "storyImage">;

type Props = Pick<ShareProps, "slug" | "image"> & {
  result: SharedGameResult;
  onClose: () => void;
};

export function GameShareDialog({ slug, result, image, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const heading = useId();
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog ref={ref} aria-labelledby={heading}
      onClose={(event) => { if (!event.currentTarget.open) onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
      className="fixed inset-0 m-auto max-h-[95dvh] w-[min(364px,calc(100%-24px))] max-w-none rounded-2xl bg-surface text-ink shadow-xl backdrop:bg-ink/50">
      <div className="relative px-3 pb-2 pt-6">
        <h2 id={heading} className="mb-6 text-center text-title-2">결과 공유</h2>
        <button type="button" aria-label="닫기" onClick={() => ref.current?.close()}
          className="absolute right-2 top-3 grid size-11 place-items-center rounded-full text-ink-2 hover:bg-brand-50">
          <X size={22} />
        </button>
        <ShareButtons slug={slug} image={image} {...result} ctaLabel="결과 보기" />
      </div>
    </dialog>
  );
}
