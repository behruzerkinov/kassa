"use client";

import { MethodTag } from "@/components/methods";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { time } from "@/lib/money";
import { useStore } from "@/lib/store";
import { useMoney } from "@/lib/use-money";
import type { Sale } from "@/lib/types";
import { useT } from "@/lib/use-t";

export function Receipt({ sale, onClose }: { sale: Sale | null; onClose: () => void }) {
  const { settings } = useStore();
  const t = useT();
  const money = useMoney();
  const count = sale ? sale.items.reduce((total, item) => total + item.qty, 0) : 0;
  const payments = sale?.payments ?? [];
  const split = payments.length > 1;
  const paidCash = sale?.method === "cash";

  return (
    <Dialog open={sale !== null} onClose={onClose} className="w-[340px]">
      {sale ? (
        <div>
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-[13px] font-medium">{settings.storeName}</h2>
            <span className="font-mono text-[11px] text-ink-3">{sale.id}</span>
          </div>
          <p className="mt-0.5 text-[11px] text-ink-3">
            {time(sale.createdAt)} · {t("receipt.items", { n: count })}
          </p>

          <div className="mt-3 space-y-1.5 border-y border-line py-2.5">
            {sale.items.map((item) => (
              <div
                key={item.name}
                className="flex items-baseline justify-between gap-3 text-[12px]"
              >
                <span className="min-w-0 truncate">
                  {item.qty > 1 ? `${item.qty} × ${item.name}` : item.name}
                </span>
                <span className="tnum shrink-0 text-ink-2">
                  {money(item.priceCents * item.qty)}
                </span>
              </div>
            ))}
          </div>

          <dl className="mt-2.5 space-y-1 text-[12px]">
            <div className="flex justify-between">
              <dt className="text-ink-2">{t("cart.subtotal")}</dt>
              <dd className="tnum">{money(sale.subtotalCents)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-2">{t("cart.tax", { n: settings.taxPercent })}</dt>
              <dd className="tnum">{money(sale.taxCents)}</dd>
            </div>
            <div className="flex items-baseline justify-between pt-1.5 text-[14px]">
              <dt className="font-medium">{t("cart.total")}</dt>
              <dd className="tnum font-medium">
                {money(sale.totalCents)}
              </dd>
            </div>
          </dl>

          <div className="mt-2.5 space-y-1 border-t border-line pt-2.5 text-[12px]">
            {split ? (
              payments.map((payment) => (
                <div key={payment.method} className="flex items-center justify-between">
                  <dt>
                    <MethodTag method={payment.method} />
                  </dt>
                  <dd className="tnum">{money(payment.amountCents)}</dd>
                </div>
              ))
            ) : (
              <div className="flex items-center justify-between">
                <dt className="text-ink-2">{t("receipt.paidBy")}</dt>
                <dd>
                  <MethodTag method={sale.method} />
                </dd>
              </div>
            )}
            {paidCash ? (
              <>
                <div className="flex justify-between">
                  <dt className="text-ink-2">{t("receipt.received")}</dt>
                  <dd className="tnum">{money(sale.receivedCents)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-2">{t("receipt.change")}</dt>
                  <dd className="tnum">{money(sale.changeCents)}</dd>
                </div>
              </>
            ) : null}
          </div>

          <Button variant="secondary" className="mt-4 w-full" onClick={onClose}>
            {t("receipt.done")}
          </Button>
        </div>
      ) : null}
    </Dialog>
  );
}
