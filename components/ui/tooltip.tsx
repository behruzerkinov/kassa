import type { ReactNode } from "react";
import { Key } from "./keycap";

export function Tip({
  label,
  keys,
  children,
}: {
  label: string;
  keys?: string;
  children: ReactNode;
}) {
  return (
    <span className="group relative inline-flex">
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute left-1/2 top-full z-40 mt-2 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-md border border-line-strong bg-card px-2 py-1 text-[11px] text-ink-2 opacity-0 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_8px_24px_-8px_rgba(0,0,0,0.7)] transition-[opacity,transform] duration-100 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-y-0 group-hover:opacity-100 group-hover:delay-[400ms] group-focus-within:translate-y-0 group-focus-within:opacity-100 group-focus-within:delay-0"
      >
        {label}
        {keys ? (
          <span className="ml-1.5 align-middle">
            <Key>{keys}</Key>
          </span>
        ) : null}
      </span>
    </span>
  );
}
