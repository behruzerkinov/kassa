export function Key({ children }: { children: string }) {
  return (
    <kbd className="inline-flex h-[17px] min-w-[17px] items-center justify-center rounded border border-line-strong bg-chrome px-1 font-mono text-[10px] leading-none text-ink-3">
      {children}
    </kbd>
  );
}
