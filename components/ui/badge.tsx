import type { ReactNode } from "react";

export type Tone = "neutral" | "green" | "amber" | "violet" | "rose";

const tones: Record<Tone, string> = {
  neutral: "bg-raised text-ink-2",
  green: "bg-tag-green-soft text-tag-green",
  amber: "bg-tag-amber-soft text-tag-amber",
  violet: "bg-tag-violet-soft text-tag-violet",
  rose: "bg-tag-rose-soft text-tag-rose",
};

export function Tag({
  tone = "neutral",
  className = "",
  children,
}: {
  tone?: Tone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex h-5 shrink-0 items-center rounded px-1.5 text-[11px] leading-none ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
