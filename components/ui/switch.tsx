"use client";

export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-4 w-7 shrink-0 rounded-full border transition-colors ${
        checked ? "border-transparent bg-ink" : "border-line-strong bg-transparent"
      }`}
    >
      <span
        className={`absolute top-1/2 h-3 w-3 -translate-y-1/2 rounded-full transition-all ${
          checked ? "left-[13px] bg-canvas" : "left-0.5 bg-ink-3"
        }`}
      />
    </button>
  );
}
