"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { dotOf } from "@/components/methods";
import { Tag, type Tone } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Key } from "@/components/ui/keycap";
import { add, useStore } from "@/lib/store";
import { useMoney } from "@/lib/use-money";
import { useT } from "@/lib/use-t";

const tones = ["green", "amber", "violet", "rose"] as const;

const toneFor = (category: string): Tone => {
  let sum = 0;
  for (const char of category) sum += char.charCodeAt(0);
  return tones[sum % tones.length];
};

export function Products() {
  const { products, cart, ready } = useStore();
  const t = useT();
  const money = useMoney();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const typing = ["INPUT", "TEXTAREA"].includes(
        (event.target as HTMLElement | null)?.tagName ?? "",
      );
      if (event.key === "F2" || (event.key === "/" && !typing)) {
        event.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const categories = useMemo(
    () => Array.from(new Set(products.map((product) => product.category))),
    [products],
  );

  const inCart = useMemo(
    () => new Map(cart.map((line) => [line.productId, line.qty])),
    [cart],
  );

  const search = query.trim().toLowerCase();
  const shown = products.filter(
    (product) =>
      (category === null || product.category === category) &&
      (product.name.toLowerCase().includes(search) ||
        product.barcode.includes(search)),
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-11 shrink-0 items-center gap-2 border-b border-line px-3">
        <div className="relative w-full max-w-[280px]">
          <Input
            ref={searchRef}
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") setQuery("");
            }}
            placeholder={t("products.search")}
            className="pr-9"
          />
          <span className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2">
            <Key>F2</Key>
          </span>
        </div>
        <span className="flex-1" />
        {query ? (
          <button
            onClick={() => setQuery("")}
            className="text-[12px] text-ink-3 transition-colors hover:text-ink"
          >
            {t("products.clear")}
          </button>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-line px-3 py-2">
        <button
          onClick={() => setCategory(null)}
          className={`h-7 shrink-0 rounded-md px-2.5 text-[12px] transition-colors ${
            category === null
              ? "bg-raised text-ink"
              : "text-ink-3 hover:bg-raised/60 hover:text-ink-2"
          }`}
        >
          {t("products.all")}
        </button>
        {categories.map((name) => (
          <button
            key={name}
            onClick={() => setCategory(name)}
            className={`flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-[12px] transition-colors ${
              category === name
                ? "bg-raised text-ink"
                : "text-ink-3 hover:bg-raised/60 hover:text-ink-2"
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${dotOf[toneFor(name)]}`} />
            {name}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {!ready ? null : shown.length === 0 ? (
          <p className="px-1 py-10 text-center text-[12px] text-ink-3">
            {query
              ? t("products.noMatch", { query })
              : t("products.none")}
          </p>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(156px,1fr))] gap-2">
            {shown.map((product) => {
              const qty = inCart.get(product.id) ?? 0;
              return (
                <button
                  key={product.id}
                  onClick={() => add(product.id)}
                  disabled={product.stock === 0}
                  title={product.barcode}
                  className="flex min-h-[76px] flex-col justify-between gap-1.5 rounded-lg border border-line bg-card px-3 py-2.5 text-left transition-colors hover:border-line-strong hover:bg-raised focus-visible:border-line-strong disabled:pointer-events-none disabled:opacity-40"
                >
                  <span className="flex items-start justify-between gap-1.5">
                    <span className="line-clamp-2 text-[13px] leading-[1.25] text-ink">
                      {product.name}
                    </span>
                    {qty > 0 ? <Tag>{qty}</Tag> : null}
                  </span>
                  <span className="flex items-center justify-between gap-2">
                    <span className="tnum text-[12px] text-ink-2">
                      {money(product.priceCents)}
                    </span>
                    {qty === 0 && product.stock <= 3 ? (
                      <Tag tone={product.stock === 0 ? "rose" : "amber"}>
                        {product.stock === 0
                          ? t("products.out")
                          : t("products.left", { n: product.stock })}
                      </Tag>
                    ) : (
                      <span className="flex min-w-0 items-center gap-1.5 text-[11px] text-ink-3">
                        <span
                          className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotOf[toneFor(product.category)]}`}
                        />
                        <span className="truncate">{product.category}</span>
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
