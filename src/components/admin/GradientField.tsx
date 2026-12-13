import { cx } from "@/lib/format";
import { gradientColor } from "@/lib/gradients";
import { buttonClass, inputClass } from "./ui";

export type GradientSetting = { enabled: boolean; color: string };

export function GradientField({ slot, value, defaultColor, onChange, disabled }: {
  slot: "card" | "banner";
  value: GradientSetting;
  defaultColor: string;
  onChange: (value: GradientSetting) => void;
  disabled: boolean;
}) {
  const label = slot === "card" ? "카드 그라데이션" : "홈 배너 그라데이션";
  const { enabled, color } = value;
  const valid = gradientColor(color);
  return (
    <fieldset disabled={disabled} className="flex min-w-0 flex-col gap-2">
      <label className="flex w-fit cursor-pointer items-center gap-2 text-label font-bold text-ink-2">
        <input type="checkbox" checked={enabled} className="size-4 accent-primary"
          onChange={(e) => onChange({ enabled: e.target.checked, color: valid ?? "" })} />
        {label}
      </label>
      <input type="hidden" name={`${slot}Gradient`} value={String(enabled)} />
      <div className={cx("flex items-center gap-2", !enabled && "opacity-50")}>
        <input type="color" aria-label={`${label} 색상 선택`} value={valid ?? defaultColor} disabled={!enabled}
          className="size-10 shrink-0 cursor-pointer rounded-lg border border-line bg-surface p-1 disabled:cursor-default"
          onChange={(e) => onChange({ enabled, color: e.target.value })} />
        <input type="text" aria-label={`${label} HEX`} placeholder={`자동 ${defaultColor}`} value={color}
          pattern="#[0-9a-fA-F]{6}" title="#rrggbb 형식으로 입력해 주세요" autoComplete="off" spellCheck={false}
          className={cx(inputClass, "h-10 min-w-0 invalid:border-blood")} disabled={!enabled}
          onChange={(e) => onChange({ enabled, color: e.target.value })} />
        <button type="button" aria-label={`${label} 자동 색상`} disabled={!enabled || !color}
          className={cx(buttonClass.secondary, "shrink-0")} onClick={() => onChange({ enabled, color: "" })}>자동</button>
      </div>
    </fieldset>
  );
}
