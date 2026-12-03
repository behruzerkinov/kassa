"use client";

import { Tag } from "@/components/ui/badge";
import { Tip } from "@/components/ui/tooltip";
import { totals } from "@/lib/money";
import { setQty, useStore } from "@/lib/store";
import { useMoney } from "@/lib/use-money";
import { useT } from "@/lib/use-t";

function Stepper({
  name,
  qty,
  onDown,
  onUp,
}: {
  name: string;
  qty: number;
  onDown: () => void;
  onUp: () => void;
}) {
  const t = useT();
  return (
    <div className="flex h-6 items-center rounded-md border border-line bg-canvas">
      <Tip label={qty === 1 ? t("cart.remove") : t("cart.oneLess")}>
        <button
          aria-label={`${qty === 1 ? t("cart.remove") : t("cart.oneLess")} ${name}`}
          onClick={onDown}
          className="flex h-6 w-6 items-center justify-center text-ink-3 transition-colors hover:text-ink"
        >
          <svg viewBox="0 0 12 12" className="h-3 w-3" aria-hidden="true">
            <path d="M2.5 6h7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
        </button>
      </Tip>
      <span className="tnum w-5 text-center text-[12px]">{qty}</span>
      <Tip label={t("cart.oneMore")}>
        <button
          aria-label={`${t("cart.oneMore")} ${name}`}
          onClick={onUp}
          className="flex h-6 w-6 items-center justify-center text-ink-3 transition-colors hover:text-ink"
        >
          <svg viewBox="0 0 12 12" className="h-3 w-3" aria-hidden="true">
            <path
              d="M6 2.5v7M2.5 6h7"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </Tip>
    </div>
  );
}

export function Cart() {
  const { cart, settings } = useStore();
  const t = useT();
  const money = useMoney();
  const { subtotal, tax, total } = totals(cart, settings.taxPercent);
  const count = cart.reduce((sum, line) => sum + line.qty, 0);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-line px-4">
        <span className="text-[13px] font-medium">{t("cart.title")}</span>
        <Tag>{t("cart.items", { n: count })}</Tag>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 py-1.5">
        {cart.length === 0 ? (
          <div className="px-2 py-8 text-center">
            <p className="text-[12px] text-ink-2">{t("cart.empty")}</p>
            <p className="mt-1 text-[11px] text-ink-3">{t("cart.emptyHint")}</p>
          </div>
        ) : (
          cart.map((line) => (
            <div key={line.productId} className="flex items-center gap-2 rounded-md px-2 py-1.5">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px]">{line.name}</p>
                <p className="tnum text-[11px] text-ink-3">
                  {t("cart.each", { amount: money(line.priceCents) })}
                </p>
              </div>
              <Stepper
                name={line.name}
                qty={line.qty}
                onDown={() => setQty(line.productId, line.qty - 1)}
                onUp={() => setQty(line.productId, line.qty + 1)}
              />
              <span className="tnum w-14 shrink-0 text-right text-[12px]">
                {money(line.priceCents * line.qty)}
              </span>
            </div>
          ))
        )}
      </div>

      <dl className="shrink-0 space-y-1 border-t border-line px-4 py-2.5 text-[12px]">
        <div className="flex justify-between">
          <dt className="text-ink-2">{t("cart.subtotal")}</dt>
          <dd className="tnum">{money(subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-ink-2">{t("cart.tax", { n: settings.taxPercent })}</dt>
          <dd className="tnum">{money(tax)}</dd>
        </div>
        <div className="flex items-baseline justify-between pt-1 text-[14px]">
          <dt className="font-medium">{t("cart.total")}</dt>
          <dd className="tnum font-medium">{money(total)}</dd>
        </div>
      </dl>
    </div>
  );
}
