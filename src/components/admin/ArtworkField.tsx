"use client";

import { useEffect, useId, useRef, type ChangeEvent, type Dispatch, type SetStateAction } from "react";
import { artworkFileError, artworkMimeTypes } from "@/lib/test-artwork";
import { cx } from "@/lib/format";
import { buttonClass } from "./ui";

export type ArtworkEdit = {
  selected: { file: File; url: string } | "remove" | null;
  error: string | null;
  checking: boolean;
};

export const initialArtworkEdit: ArtworkEdit = { selected: null, error: null, checking: false };

export function attachmentPreview(edit: ArtworkEdit, saved: string | null) {
  if (edit.selected === "remove") return null;
  return edit.selected?.url ?? saved;
}

export function ArtworkField({ label, edit, hasAttachment, onChange, disabled }: {
  label: string;
  edit: ArtworkEdit;
  hasAttachment: boolean;
  onChange: Dispatch<SetStateAction<ArtworkEdit>>;
  disabled: boolean;
}) {
  const id = useId();
  const requestId = useRef(0);
  const previewUrl = useRef<string | null>(null);
  const { selected, error, checking } = edit;
  const file = selected === "remove" ? null : selected?.file;

  useEffect(() => () => {
    requestId.current++;
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
  }, []);

  function replaceSelection(next: ArtworkEdit["selected"]) {
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
    previewUrl.current = next && next !== "remove" ? next.url : null;
    onChange({ selected: next, error: null, checking: false });
  }

  function cancelSelection() {
    requestId.current++;
    if (checking || error) {
      onChange((current) => ({ ...current, error: null, checking: false }));
    } else {
      replaceSelection(null);
    }
  }

  async function selectFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const nextFile = input.files?.[0];
    input.value = "";
    if (!nextFile) return;

    const id = ++requestId.current;
    const inputError = artworkFileError(nextFile);
    if (inputError) {
      onChange((current) => ({ ...current, error: inputError, checking: false }));
      return;
    }

    onChange((current) => ({ ...current, error: null, checking: true }));
    const error = await decodedImageError(nextFile);
    // 파일을 다시 고르거나 선택을 취소하면 진행 중이던 검증 결과는 버린다.
    if (id !== requestId.current) return;
    if (error) {
      onChange((current) => ({ ...current, error, checking: false }));
      return;
    }
    replaceSelection({ file: nextFile, url: URL.createObjectURL(nextFile) });
  }

  return (
    <fieldset className="flex min-w-0 flex-col gap-1.5" disabled={disabled}>
      <legend className="mb-1.5 text-label font-bold text-ink-2">{label}</legend>
      <div className="flex flex-wrap items-center gap-2">
        <input id={id} type="file" accept={Array.from(artworkMimeTypes).join(",")} onChange={selectFile}
          aria-label={`${label} 파일 선택`} aria-describedby={`${id}-status`} aria-invalid={Boolean(error)}
          className="peer sr-only" />
        <label htmlFor={id} className={cx(buttonClass.secondary,
          "cursor-pointer peer-focus-visible:ring-2 peer-focus-visible:ring-primary peer-disabled:opacity-50")}>
          파일 선택
        </label>
        {(selected || error || checking) && (
          <button type="button" className={buttonClass.secondary} onClick={cancelSelection}>
            {selected === "remove" && !checking && !error ? "제거 취소" : "선택 취소"}
          </button>
        )}
        {hasAttachment && !selected && !checking && !error && (
          <button type="button" className={buttonClass.secondary}
            onClick={() => replaceSelection("remove")}>첨부 제거</button>
        )}
      </div>
      <p id={`${id}-status`} className="break-all text-caption text-ink-3" aria-live="polite">
        {checking ? "이미지 확인 중…" : file?.name ?? (selected === "remove" ? "저장하면 첨부 이미지가 제거돼요."
          : hasAttachment ? "이미지가 첨부되어 있어요." : "WebP, PNG, JPEG · 최대 1 MiB")}
      </p>
      {error && <p className="text-caption text-blood" role="alert">{error}</p>}
    </fieldset>
  );
}

async function decodedImageError(file: File) {
  try {
    const bitmap = await createImageBitmap(file);
    const { width, height } = bitmap;
    bitmap.close();
    if (width > 4096 || height > 4096 || width * height > 12_000_000) {
      return "이미지는 한 변 4,096px, 전체 1,200만 화소 이하여야 해요.";
    }
    return null;
  } catch {
    return "이미지를 열 수 없어요. 파일을 확인하고 다시 선택해 주세요.";
  }
}
