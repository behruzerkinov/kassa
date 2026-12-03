"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { CommandPalette } from "@/components/command-palette";
import { LockScreen } from "@/components/lock";
import { Key } from "@/components/ui/keycap";
import { Toaster } from "@/components/ui/toast";
import { localeTag, type MsgKey } from "@/lib/i18n";
import { isToday } from "@/lib/money";
import { init, useStore } from "@/lib/store";
import { useMoney } from "@/lib/use-money";
import { useT } from "@/lib/use-t";

const glyphs = {
  register: (
    <path d="M3.5 3.5h4v4h-4zM9.5 3.5h4v4h-4zM3.5 9.5h4v4h-4zM9.5 9.5h4v4h-4z" />
  ),
  sales: <path d="M4 2.5v11l2-1.1 2 1.1 2-1.1 2 1.1v-11zM6.5 5.5h4M6.5 8h4" />,
  settings: <path d="M3 5h10M3 8h10M3 11h10M6.5 3.5v3M10.5 6.5v3M7.5 9.5v3" />,
};

const pages: { href: string; key: MsgKey; glyph: ReactNode }[] = [
  { href: "/", key: "nav.register", glyph: glyphs.register },
  { href: "/sales", key: "nav.sales", glyph: glyphs.sales },
  { href: "/settings", key: "nav.settings", glyph: glyphs.settings },
];

const titles: Record<string, MsgKey> = {
  "/": "nav.register",
  "/sales": "nav.sales",
  "/settings": "nav.settings",
};

export function Shell({ children }: { children: ReactNode }) {
  const { settings, sales, ready } = useStore();
  const t = useT();
  const money = useMoney();
  const pathname = (usePathname() ?? "/").replace(/\/+$/, "") || "/";

  useEffect(() => {
    void init();
  }, []);

  useEffect(() => {
    document.documentElement.lang = localeTag(settings.locale);
  }, [settings.locale]);

  const today = sales
    .filter((sale) => isToday(sale.createdAt))
    .reduce((sum, sale) => sum + sale.totalCents, 0);

  return (
    <div className="flex h-dvh overflow-hidden bg-canvas">
      <aside className="flex w-[224px] shrink-0 flex-col border-r border-line bg-chrome">
        <div className="flex h-12 items-center gap-2 px-3">
          <span className="flex h-5 w-5 items-center justify-center rounded bg-accent text-[11px] font-semibold text-accent-ink">
            K
          </span>
          <span className="truncate text-[13px] font-medium">{settings.storeName}</span>
        </div>

        <nav className="flex flex-col gap-0.5 px-2 py-1">
          {pages.map((page) => {
            const active = pathname === page.href;
            return (
              <Link
                key={page.href}
                href={page.href}
                aria-current={active ? "page" : undefined}
                className={`flex h-8 items-center gap-2 rounded-md px-2 text-[13px] transition-colors ${
                  active
                    ? "bg-raised text-ink"
                    : "text-ink-2 hover:bg-raised/60 hover:text-ink"
                }`}
              >
                <svg
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4 shrink-0"
                  aria-hidden="true"
                >
                  {page.glyph}
                </svg>
                {t(page.key)}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto flex items-center justify-between px-3 py-3 text-[11px] text-ink-3">
          <span>{t("nav.command")}</span>
          <span className="flex items-center gap-1">
            <Key>⌘</Key>
            <Key>K</Key>
          </span>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-line px-4">
          <div className="flex min-w-0 items-center gap-1.5">
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-3.5 w-3.5 shrink-0 text-ink-3"
              aria-hidden="true"
            >
              <path d="M9.5 3.5 5 8l4.5 4.5" />
            </svg>
            <h1 className="truncate text-[13px] font-medium">
              {t(titles[pathname] ?? "nav.register")}
            </h1>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="text-[11px] text-ink-3">{t("sales.today")}</span>
            <span className="tnum text-[12px] text-ink-2">
              {ready ? money(today) : t("header.loading")}
            </span>
          </div>
        </header>
        <main className="min-h-0 flex-1 overflow-hidden">{children}</main>
      </div>

      <CommandPalette />
      <LockScreen />
      <Toaster />
    </div>
  );
}
