import type { ButtonHTMLAttributes } from "react";

const variants = {
  primary:
    "bg-accent text-accent-ink hover:bg-white active:bg-ink",
  secondary:
    "border border-line bg-card text-ink shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)] hover:border-line-strong hover:bg-raised",
  ghost: "text-ink-2 hover:bg-raised hover:text-ink",
  quiet: "text-ink-3 hover:text-ink",
} as const;

const sizes = {
  sm: "h-7 rounded-md px-2 text-[12px]",
  md: "h-8 rounded-md px-3 text-[13px]",
  lg: "h-10 rounded-lg px-4 text-[13px]",
} as const;

export function Button({
  variant = "secondary",
  size = "md",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
}) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-1.5 font-medium transition-colors disabled:pointer-events-none disabled:opacity-40 ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    />
  );
}
