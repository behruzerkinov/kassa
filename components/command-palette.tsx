"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { LOCALES } from "@/lib/i18n";
import { add, saveSettings, useStore } from "@/lib/store";
import { useMoney } from "@/lib/use-money";
import { useT } from "@/lib/use-t";

type Item = { id: string; label: string; hint?: string; run: () => void };

const score = (query: string, text: string) => {
  if (!query) return 1;
  const target = text.toLowerCase();
  let index = 0;
  for (let i = 0; i < target.length && index < query.length; i++) {
    if (target[i] === query[index]) index++;
  }
  if (index < query.length) return 0;
  return target.startsWith(query) ? 3 : 1;
};

export function CommandPalette() {
  const router = useRouter();
  const { products, cart, settings } = useStore();
  const t = useT();
  const money = useMoney();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setQuery("");
        setActive(0);
        setOpen((value) => !value);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const close = (run: () => void) => () => {
    run();
    setOpen(false);
  };

  const items: Item[] = [
    {
      id: "nav-register",
      label: t("palette.register"),
      run: close(() => router.push("/")),
    },
    {
      id: "nav-sales",
      label: t("palette.sales"),
      run: close(() => router.push("/sales")),
    },
    {
      id: "nav-settings",
      label: t("palette.settings"),
      run: close(() => router.push("/settings")),
    },
    ...LOCALES.map((locale) => ({
      id: `lang-${locale.id}`,
      label: `${t("settings.language")}: ${locale.label}`,
      hint: settings.locale === locale.id ? "✓" : undefined,
      run: close(() => void saveSettings({ locale: locale.id })),
    })),
    ...products.map((product) => ({
      id: product.id,
      label: t("palette.add", { name: product.name }),
      hint: money(product.priceCents),
      run: close(() => add(product.id)),
    })),
  ];

  const search = query.trim().toLowerCase();
  const results = items
    .map((item) => ({ item, rank: score(search, item.label) }))
    .filter((entry) => entry.rank > 0)
    .sort((a, b) => b.rank - a.rank)
    .slice(0, 8)
    .map((entry) => entry.item);

  const index = Math.min(active, Math.max(0, results.length - 1));

  return (
    <Dialog open={open} onClose={() => setOpen(false)} className="w-[440px] p-0">
      <Input
        autoFocus
        value={query}
        placeholder={t("palette.placeholder")}
        onChange={(event) => {
          setQuery(event.target.value);
          setActive(0);
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setActive((value) => Math.min(value + 1, results.length - 1));
          }
          if (event.key === "ArrowUp") {
            event.preventDefault();
            setActive((value) => Math.max(value - 1, 0));
          }
          if (event.key === "Enter" && results[index]) {
            event.preventDefault();
            results[index].run();
          }
        }}
        className="h-10 rounded-none rounded-t-xl border-0 border-b border-line bg-transparent px-3 text-[13px] hover:border-line"
      />

      <ul className="max-h-[46vh] overflow-y-auto p-1.5">
        {results.map((item, position) => (
          <li key={item.id}>
            <button
              onClick={item.run}
              onMouseEnter={() => setActive(position)}
              className={`flex h-8 w-full items-center justify-between gap-3 rounded-md px-2 text-left text-[13px] ${
                position === index ? "bg-raised text-ink" : "text-ink-2"
              }`}
            >
              <span className="truncate">{item.label}</span>
              {item.hint ? (
                <span className="tnum shrink-0 text-[11px] text-ink-3">{item.hint}</span>
              ) : null}
            </button>
          </li>
        ))}
        {results.length === 0 ? (
          <li className="px-2 py-6 text-center text-[12px] text-ink-3">
            {t("palette.nothing", { query })}
          </li>
        ) : null}
      </ul>

      {cart.length > 0 ? (
        <p className="border-t border-line px-3 py-1.5 text-[11px] text-ink-3">
          {t("palette.inCart", { n: cart.reduce((count, line) => count + line.qty, 0) })}
        </p>
      ) : null}
    </Dialog>
  );
}
