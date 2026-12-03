"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function Dialog({
  open,
  onClose,
  className = "",
  children,
}: {
  open: boolean;
  onClose: () => void;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className={`m-auto max-w-[calc(100vw-2rem)] rounded-xl border border-line-strong bg-card p-4 text-ink shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08),0_16px_32px_-8px_rgba(0,0,0,0.6)] ${className}`}
    >
      {open ? children : null}
    </dialog>
  );
}
