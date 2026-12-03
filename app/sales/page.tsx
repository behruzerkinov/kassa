"use client";

import { SalesList } from "@/components/sales/sales-list";
import { isToday } from "@/lib/money";
import { useStore } from "@/lib/store";
import { useMoney } from "@/lib/use-money";
import { useT } from "@/lib/use-t";

export default function SalesPage() {
  const { sales } = useStore();
  const t = useT();
  const money = useMoney();
  const today = sales.filter((sale) => isToday(sale.createdAt));
  const total = today.reduce((sum, sale) => sum + sale.totalCents, 0);

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-2xl px-6 py-6">
        <div className="mb-4 flex items-end justify-between">
          <div>
            <p className="text-[11px] text-ink-3">{t("sales.today")}</p>
            <p className="tnum mt-0.5 text-[24px] font-medium tracking-[-0.022em]">
              {money(total)}
            </p>
          </div>
          <p className="text-[12px] text-ink-2">{t("sales.count", { n: today.length })}</p>
        </div>

        <SalesList />
      </div>
    </div>
  );
}
