"use client";

import { Tag, type Tone } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { saveSettings, toast, useStore } from "@/lib/store";
import { METHODS, type PaymentMethod } from "@/lib/types";
import { useT } from "@/lib/use-t";

export const methodTone: Record<PaymentMethod, Tone> = {
  cash: "green",
  card: "neutral",
  click: "amber",
  payme: "rose",
  uzum: "violet",
};

export const dotOf: Record<Tone, string> = {
  neutral: "bg-ink-3",
  green: "bg-tag-green",
  amber: "bg-tag-amber",
  violet: "bg-tag-violet",
  rose: "bg-tag-rose",
};

export function MethodTag({ method }: { method: PaymentMethod }) {
  const t = useT();
  return <Tag tone={methodTone[method]}>{t(`payment.${method}`)}</Tag>;
}

export function MethodList() {
  const { settings } = useStore();
  const t = useT();

  return (
    <ul className="divide-y divide-line">
      {METHODS.map((method) => {
        const on = settings.methods.includes(method);
        return (
          <li key={method} className="flex h-9 items-center justify-between gap-3 px-1.5">
            <span className="flex min-w-0 items-center gap-2 text-[12px]">
              <span
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotOf[methodTone[method]]}`}
              />
              <span className="truncate">{t(`payment.${method}`)}</span>
            </span>
            <Switch
              checked={on}
              label={t(`payment.${method}`)}
              onChange={(next) => {
                const methods = next
                  ? [...settings.methods, method]
                  : settings.methods.filter((item) => item !== method);
                if (!methods.length) {
                  toast(t("toast.lastMethod"), "error");
                  return;
                }
                void saveSettings({ methods });
              }}
            />
          </li>
        );
      })}
    </ul>
  );
}
