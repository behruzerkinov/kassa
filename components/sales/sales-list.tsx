"use client";

import { useEffect, useState } from "react";
import { MethodTag } from "@/components/methods";
import { Receipt } from "@/components/receipt";
import { Key } from "@/components/ui/keycap";
import { isToday, time } from "@/lib/money";
import { useStore } from "@/lib/store";
import { useMoney } from "@/lib/use-money";
import type { Sale } from "@/lib/types";
import { useT } from "@/lib/use-t";

export function SalesList() {
  const { sales, ready } = useStore();
  const t = useT();
  const money = useMoney();
  const [selected, setSelected] = useState<Sale | null>(null);
  const [focus, setFocus] = useState(0);

  const today = sales.filter((sale) => isToday(sale.createdAt));

  useEffect(() => {
    document.getElementById(`sale-${focus}`)?.scrollIntoView({ block: "nearest" });
  }, [focus]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (selected) return;
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA"].includes(target.tagName)) return;

      if (event.key === "j" || event.key === "ArrowDown") {
        event.preventDefault();
        setFocus((value) => Math.min(value + 1, today.length - 1));
      } else if (event.key === "k" || event.key === "ArrowUp") {
        event.preventDefault();
        setFocus((value) => Math.max(value - 1, 0));
      } else if (event.key === "Enter" && today[focus]) {
        setSelected(today[focus]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [today, focus, selected]);

  if (ready && today.length === 0) {
    return (
      <div className="rounded-lg border border-line bg-card px-4 py-10 text-center">
        <p className="text-[13px] text-ink-2">{t("sales.empty")}</p>
        <p className="mt-1 text-[12px] text-ink-3">{t("sales.emptyHint")}</p>
      </div>
    );
  }

  return (
    <>
      <div className="overflow-hidden rounded-lg border border-line bg-card">
        {today.map((sale, position) => (
          <button
            key={sale.id}
            id={`sale-${position}`}
            onClick={() => {
              setFocus(position);
              setSelected(sale);
            }}
            className={`flex h-9 w-full items-center gap-3 px-3 text-left text-[12px] transition-colors ${
              position === focus ? "bg-raised" : "hover:bg-raised/60"
            } ${position > 0 ? "border-t border-line" : ""}`}
          >
            <span className="tnum w-12 shrink-0 text-ink-3">{time(sale.createdAt)}</span>
            <span className="shrink-0 font-mono text-[11px] text-ink-3">{sale.id}</span>
            {sale.payments.length > 1 ? (
              sale.payments.map((payment) => (
                <MethodTag key={payment.method} method={payment.method} />
              ))
            ) : (
              <MethodTag method={sale.method} />
            )}
            <span className="flex-1 truncate text-ink-2">
              {sale.items
                .map((item) => (item.qty > 1 ? `${item.qty}× ${item.name}` : item.name))
                .join(", ")}
            </span>
            <span className="tnum shrink-0">{money(sale.totalCents)}</span>
          </button>
        ))}
      </div>

      <p className="mt-2 flex items-center gap-1 text-[11px] text-ink-3">
        <Key>J</Key>
        <Key>K</Key>
        <span className="ml-1">{t("sales.move")}</span>
        <Key>↵</Key>
        <span>{t("sales.open")}</span>
      </p>

      <Receipt sale={selected} onClose={() => setSelected(null)} />
    </>
  );
}
