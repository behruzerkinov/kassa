"use client";

import { useStore } from "@/lib/store";

export function Toaster() {
  const { toast } = useStore();
  if (!toast) return null;

  return (
    <div
      role="status"
      className="pointer-events-none fixed bottom-4 left-1/2 z-50 -translate-x-1/2"
    >
      <div
        className={`rounded-md border px-3 py-1.5 text-[12px] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_8px_24px_-8px_rgba(0,0,0,0.7)] ${
          toast.tone === "error"
            ? "border-danger/40 bg-card text-danger"
            : "border-line-strong bg-card text-ink"
        }`}
      >
        {toast.text}
      </div>
    </div>
  );
}
