"use client";

import { useEffect, useRef, useState } from "react";
import { MethodList, dotOf, methodTone } from "@/components/methods";
import { Tag } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tip } from "@/components/ui/tooltip";
import { toAmount, toCents, totals } from "@/lib/money";
import { checkout, useStore } from "@/lib/store";
import { METHODS, type PaymentMethod, type Sale } from "@/lib/types";
import { useMoney } from "@/lib/use-money";
import { useT } from "@/lib/use-t";

function Gear() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      className="h-3.5 w-3.5"
      aria-hidden="true"
    >
      <path d="M2.5 5h6M11.5 5h2M2.5 11h2M7.5 11h6" />
      <circle cx="10" cy="5" r="1.5" />
      <circle cx="6" cy="11" r="1.5" />
    </svg>
  );
}

function Back() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-3.5 w-3.5"
      aria-hidden="true"
    >
      <path d="M9.5 3.5 5 8l4.5 4.5" />
    </svg>
  );
}

function Close() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
      className="h-3.5 w-3.5"
      aria-hidden="true"
    >
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  );
}

function Check() {
  return (
    <svg
      viewBox="0 0 12 12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-3 w-3 shrink-0"
      aria-hidden="true"
    >
      <path d="M2.5 6.2 5 8.6l4.5-5" />
    </svg>
  );
}

const Kbd = () => (
  <span className="ml-1 rounded border border-current px-1 font-mono text-[10px] opacity-50">
    F4
  </span>
);

const iconButton =
  "flex h-7 w-7 items-center justify-center rounded-md text-ink-3 transition-colors hover:bg-raised hover:text-ink";

export function Payment({ onCharged }: { onCharged: (sale: Sale) => void }) {
  const { cart, settings } = useStore();
  const t = useT();
  const { total } = totals(cart, settings.taxPercent);
  const money = useMoney();
  const enabled = METHODS.filter((method) => settings.methods.includes(method));
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"pay" | "methods">("pay");
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [received, setReceived] = useState("");
  const [split, setSplit] = useState(false);
  const [card, setCard] = useState("");
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const count = cart.reduce((sum, line) => sum + line.qty, 0);
  const cardCents = method === "cash" && split ? Math.min(toCents(card), total) : 0;
  const cashDue = total - cardCents;
  const receivedCents = method === "cash" ? toCents(received) : total;
  const short = method === "cash" && receivedCents < cashDue;
  const changeCents = Math.max(0, receivedCents - cashDue);

  useEffect(() => {
    if (!settings.methods.includes(method) && settings.methods[0]) {
      setMethod(settings.methods[0]);
    }
  }, [settings.methods, method]);

  useEffect(() => {
    if (!open) return;
    setSplit(false);
    setCard("");
    setReceived(method === "cash" ? toAmount(total) : "");
  }, [open, method, total]);

  const run = async () => {
    if (busyRef.current || short || !cart.length) return;
    busyRef.current = true;
    setBusy(true);
    const sale = await checkout({ method, receivedCents, cardCents });
    busyRef.current = false;
    setBusy(false);
    if (sale) {
      setOpen(false);
      onCharged(sale);
    }
  };

  const latest = useRef(run);
  latest.current = run;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "F4") return;
      event.preventDefault();
      if (open) {
        void latest.current();
      } else if (cart.length) {
        setView("pay");
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, cart.length]);

  return (
    <>
      <div className="shrink-0 border-t border-line bg-chrome p-3">
        <Button
          variant="primary"
          size="lg"
          className="w-full"
          disabled={!cart.length}
          onClick={() => {
            setView("pay");
            setOpen(true);
          }}
        >
          {t("cart.pay", { amount: money(total) })}
          <Kbd />
        </Button>
      </div>

      <Dialog open={open} onClose={() => setOpen(false)} className="w-[400px] p-0">
        <div className="flex h-11 items-center gap-1 border-b border-line px-1.5">
          {view === "methods" ? (
            <button
              type="button"
              onClick={() => setView("pay")}
              aria-label={t("payment.close")}
              className={iconButton}
            >
              <Back />
            </button>
          ) : null}
          <h2 className="min-w-0 truncate text-[13px] font-medium">
            {view === "pay" ? t("payment.title") : t("payment.settings")}
          </h2>
          {view === "pay" ? <Tag className="ml-1">{t("cart.items", { n: count })}</Tag> : null}
          <span className="flex-1" />
          {view === "pay" ? (
            <Tip label={t("payment.settings")}>
              <button
                type="button"
                onClick={() => setView("methods")}
                aria-label={t("payment.settings")}
                className={iconButton}
              >
                <Gear />
              </button>
            </Tip>
          ) : null}
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={t("payment.close")}
            className={iconButton}
          >
            <Close />
          </button>
        </div>

        {view === "pay" ? (
          <div className="p-3">
            <div className="mb-3">
              <p className="text-[11px] text-ink-3">{t("cart.total")}</p>
              <p className="tnum mt-0.5 text-[24px] font-medium tracking-[-0.022em]">
                {money(total)}
              </p>
            </div>

            <p className="mb-1.5 text-[11px] text-ink-3">{t("payment.choose")}</p>
            <div className="mb-3 grid grid-cols-2 gap-1.5">
              {enabled.map((option) => {
                const active = option === method;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setMethod(option)}
                    aria-pressed={active}
                    className={`flex h-9 items-center gap-2 rounded-md border px-2 text-left transition-colors ${
                      active
                        ? "border-line-strong bg-raised text-ink"
                        : "border-line bg-card text-ink-2 hover:bg-raised/60"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotOf[methodTone[option]]}`}
                    />
                    <span className="min-w-0 flex-1 truncate text-[12px]">
                      {t(`payment.${option}`)}
                    </span>
                    {active ? <Check /> : null}
                  </button>
                );
              })}
            </div>

            {method === "cash" ? (
              <div className="mb-3 space-y-1.5">
                <label className="flex items-center justify-between gap-2">
                  <span className="text-[12px] text-ink-2">{t("payment.cashReceived")}</span>
                  <Input
                    inputMode="decimal"
                    value={received}
                    onChange={(event) => setReceived(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") void run();
                    }}
                    onFocus={(event) => event.currentTarget.select()}
                    aria-invalid={short}
                    className={`tnum h-7 w-24 text-right ${
                      short ? "border-tag-rose/60" : ""
                    }`}
                  />
                </label>
                <div className="flex items-baseline justify-between gap-3 text-[12px]">
                  <span className={short ? "text-tag-rose" : "text-ink-2"}>
                    {short
                      ? t("payment.short", {
                          amount: money(cashDue - receivedCents),
                        })
                      : t("payment.change")}
                  </span>
                  <span className={`tnum ${short ? "text-tag-rose" : ""}`}>
                    {money(changeCents)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[12px] text-ink-2">{t("payment.split")}</span>
                  <Switch
                    checked={split}
                    label={t("payment.split")}
                    onChange={(next) => {
                      setSplit(next);
                      setCard("");
                      setReceived(toAmount(total));
                    }}
                  />
                </div>

                {split ? (
                  <>
                    <label className="flex items-center justify-between gap-2">
                      <span className="text-[12px] text-ink-2">{t("payment.cardAmount")}</span>
                      <Input
                        inputMode="decimal"
                        value={card}
                        aria-label={t("payment.cardAmount")}
                        onChange={(event) => {
                          const next = event.target.value;
                          setCard(next);
                          setReceived(toAmount(Math.max(0, total - Math.min(toCents(next), total))));
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") void run();
                        }}
                        onFocus={(event) => event.currentTarget.select()}
                        className="tnum h-7 w-24 text-right"
                      />
                    </label>
                    <div className="flex items-baseline justify-between gap-3 text-[12px] text-ink-2">
                      <span>{t("payment.cash")}</span>
                      <span className="tnum">{money(cashDue)}</span>
                    </div>
                  </>
                ) : null}
              </div>
            ) : (
              <p className="mb-3 rounded-md border border-line bg-card px-2.5 py-2 text-[12px] leading-snug text-ink-3">
                {method === "card"
                  ? t("payment.cardHint")
                  : t("payment.onlineHint", { method: t(`payment.${method}`) })}
              </p>
            )}

            <Button
              variant="primary"
              size="lg"
              className="w-full"
              disabled={busy || short || !cart.length}
              onClick={() => void run()}
            >
              {t("payment.charge", { amount: money(total) })}
              <Kbd />
            </Button>
          </div>
        ) : (
          <div className="p-3">
            <p className="mb-2.5 text-[11px] leading-relaxed text-ink-3">
              {t("payment.settingsHint")}
            </p>
            <MethodList />
            <p className="mt-2.5 text-[11px] text-ink-3">{t("payment.keepOne")}</p>
          </div>
        )}
      </Dialog>
    </>
  );
}
