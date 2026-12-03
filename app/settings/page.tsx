"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { MethodList } from "@/components/methods";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { LOCALES, type Locale } from "@/lib/i18n";
import { listPrinters, printReceipt, setAutostart } from "@/lib/printers";
import { testLines } from "@/lib/receipt-lines";
import { saveSettings, toast, useStore } from "@/lib/store";
import { useMoney } from "@/lib/use-money";
import { useT } from "@/lib/use-t";
import type { Paper, Settings } from "@/lib/types";

const selectClass =
  "h-8 rounded-md border border-line bg-canvas px-2 text-[12px] text-ink transition-colors hover:border-line-strong focus-visible:border-line-strong";

const idle = [0, 1, 3, 5, 10, 15, 30];

function Seg<T extends string>({
  value,
  options,
  label,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  label?: string;
  onChange: (next: T) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="inline-flex gap-0.5 rounded-md border border-line bg-canvas p-0.5"
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={option.label}
            onClick={() => {
              if (!active) onChange(option.value);
            }}
            className={`h-7 rounded px-2.5 text-[12px] font-medium transition-colors ${
              active
                ? "bg-raised text-ink shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]"
                : "text-ink-3 hover:text-ink"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function Row({
  title,
  desc,
  error,
  children,
}: {
  title: string;
  desc?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="min-w-0">
        <div className="truncate text-[12.5px] font-medium">{title}</div>
        {desc ? (
          <p className="mt-0.5 text-[11.5px] leading-snug text-ink-3">{desc}</p>
        ) : null}
      </div>
      <div className="shrink-0">
        {children}
        {error ? <p className="mt-1.5 text-[11px] text-danger sm:text-right">{error}</p> : null}
      </div>
    </div>
  );
}

function Group({ children }: { children: ReactNode }) {
  return (
    <div className="divide-y divide-line rounded-lg border border-line bg-card">
      {children}
    </div>
  );
}

function Heading({ children }: { children: ReactNode }) {
  return (
    <h2 className="mb-2 text-[11px] font-medium uppercase tracking-[0.08em] text-ink-3">
      {children}
    </h2>
  );
}

function useDebounced(value: string, save: (next: string) => void, delay = 400) {
  const [draft, setDraft] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => setDraft(value), [value]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const edit = (next: string) => {
    setDraft(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => save(next), delay);
  };

  return [draft, edit] as const;
}

function Reload() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      aria-hidden="true"
      className="h-3.5 w-3.5"
    >
      <path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9M13.5 2.5v2.8h-2.8" />
    </svg>
  );
}

type PrinterStatus = "checking" | "ready" | "empty" | "failed";

function usePrinters() {
  const [names, setNames] = useState<string[]>([]);
  const [demo, setDemo] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState<PrinterStatus>("checking");

  const check = useCallback(async () => {
    setStatus("checking");
    setError("");
    try {
      const found = await listPrinters();
      setNames(found.names);
      setDemo(found.demo);
      setStatus(found.names.length ? "ready" : "empty");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
      setStatus("failed");
    }
  }, []);

  useEffect(() => {
    void check();
  }, [check]);

  return { names, demo, error, status, check };
}

export default function SettingsPage() {
  const { settings } = useStore();
  const t = useT();
  const money = useMoney();
  const info = usePrinters();
  const [save, setSave] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const [printing, setPrinting] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(saveTimer.current), []);

  const change = useCallback(async (patch: Partial<Settings>) => {
    setSave("saving");
    const ok = await saveSettings(patch);
    setSave(ok ? "saved" : "failed");
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => setSave("idle"), 1700);
  }, []);

  const [name, editName] = useDebounced(settings.storeName, (next) => {
    const trimmed = next.trim();
    if (trimmed) void change({ storeName: trimmed });
  });

  const [currency, editCurrency] = useDebounced(settings.currency, (next) =>
    void change({ currency: next.trim() }),
  );

  const [tax, editTax] = useDebounced(String(settings.taxPercent), (next) => {
    const value = Number(next.replace(",", "."));
    if (next.trim() && Number.isFinite(value) && value >= 0 && value <= 100) {
      void change({ taxPercent: Math.round(value) });
    }
  });

  const rate = Number(tax.replace(",", "."));
  const taxBad = tax.trim() === "" || !Number.isFinite(rate) || rate < 0 || rate > 100;
  const previewRate = taxBad ? settings.taxPercent : rate;
  const sample = 62_000_00;
  const sampleTax = Math.round((sample * previewRate) / 100);
  const nameMissing = !name.trim();

  const printerOptions = [...info.names];
  if (settings.printer && !printerOptions.includes(settings.printer)) {
    printerOptions.unshift(settings.printer);
  }

  const test = async () => {
    if (!settings.printer || printing) return;
    setPrinting(true);
    try {
      await printReceipt(settings.printer, settings.paper, testLines(settings));
      toast(t("settings.testSent"));
    } catch {
      toast(t("settings.testFailed"), "error");
    }
    setPrinting(false);
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-[640px] px-6 pb-24">
        <header className="sticky top-0 z-10 -mx-6 flex items-end justify-between gap-3 border-b border-line bg-canvas/95 px-6 pb-3 pt-6 backdrop-blur">
          <div className="min-w-0">
            <h1 className="text-[19px] font-medium tracking-[-0.02em]">
              {t("settings.title")}
            </h1>
            <p className="mt-0.5 truncate text-[12px] text-ink-3">
              {t("settings.autosave")}
            </p>
          </div>
          <span
            aria-live="polite"
            className={`inline-flex h-[26px] shrink-0 items-center gap-1.5 rounded-full border border-line bg-card px-2.5 text-[11.5px] text-ink-2 transition-opacity ${
              save === "idle" ? "opacity-0" : "opacity-100"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                save === "failed"
                  ? "bg-danger"
                  : save === "saving"
                    ? "animate-pulse bg-ink-3"
                    : "bg-tag-green"
              }`}
            />
            {save === "saving"
              ? t("settings.saving")
              : save === "failed"
                ? t("toast.settingsNotSaved")
                : t("settings.saved")}
          </span>
        </header>

        <section className="pt-6">
          <Heading>{t("settings.title")}</Heading>
          <Group>
            <Row
              title={t("settings.storeName")}
              desc={t("settings.storeHint")}
              error={nameMissing ? t("settings.required") : undefined}
            >
              <Input
                value={name}
                maxLength={40}
                onChange={(event) => editName(event.target.value)}
                aria-invalid={nameMissing}
                className={`h-8 w-[220px] text-right ${
                  nameMissing ? "border-danger" : ""
                }`}
              />
            </Row>
            <Row title={t("settings.currency")} desc={t("settings.currencyHint")}>
              <div className="flex items-center gap-2">
                <Input
                  value={currency}
                  maxLength={6}
                  aria-label={t("settings.currency")}
                  onChange={(event) => editCurrency(event.target.value)}
                  className="h-8 w-24 text-center"
                />
                <Seg
                  value={settings.currencyPos}
                  label={t("settings.currency")}
                  options={[
                    { value: "before", label: t("settings.before") },
                    { value: "after", label: t("settings.after") },
                  ]}
                  onChange={(currencyPos) => void change({ currencyPos })}
                />
              </div>
            </Row>
            <Row
              title={t("settings.tax")}
              desc={t("settings.taxHint")}
              error={taxBad ? t("settings.taxError") : undefined}
            >
              <span className="relative inline-flex">
                <Input
                  inputMode="decimal"
                  value={tax}
                  aria-invalid={taxBad}
                  aria-label={t("settings.tax")}
                  onChange={(event) => editTax(event.target.value)}
                  className={`tnum h-8 w-24 pr-8 text-right ${
                    taxBad ? "border-danger" : ""
                  }`}
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[12px] text-ink-3">
                  %
                </span>
              </span>
            </Row>
            <div className="bg-canvas px-4 py-3">
              <p className="mb-1.5 text-[10.5px] font-medium uppercase tracking-[0.08em] text-ink-3">
                {t("settings.receipt")}
              </p>
              <div className="grid gap-1 text-[12px]">
                <div className="flex justify-between text-ink-2">
                  <span>{t("cart.subtotal")}</span>
                  <span className="tnum">{money(sample)}</span>
                </div>
                <div className="flex justify-between text-ink-2">
                  <span>{t("cart.tax", { n: previewRate })}</span>
                  <span className="tnum">{money(sampleTax)}</span>
                </div>
                <div className="mt-0.5 flex justify-between border-t border-dashed border-line-strong pt-2 font-medium">
                  <span>{t("cart.total")}</span>
                  <span className="tnum">{money(sample + sampleTax)}</span>
                </div>
              </div>
            </div>
          </Group>
        </section>

        <section className="pt-6">
          <Heading>{t("settings.language")}</Heading>
          <Group>
            <Row title={t("settings.language")} desc={t("settings.languageHint")}>
              <Seg
                value={settings.locale}
                label={t("settings.language")}
                options={LOCALES.map((locale) => ({
                  value: locale.id,
                  label: locale.label,
                }))}
                onChange={(locale: Locale) => void change({ locale })}
              />
            </Row>
          </Group>
        </section>

        <section className="pt-6">
          <Heading>{t("payment.settings")}</Heading>
          <Group>
            <div className="px-2 py-1">
              <MethodList />
            </div>
            {settings.methods.length === 1 ? (
              <p className="px-4 py-2.5 text-[11.5px] text-tag-amber">
                {t("payment.keepOne")}
              </p>
            ) : null}
          </Group>
        </section>

        <section className="pt-6">
          <Heading>{t("settings.printer")}</Heading>
          <Group>
            <Row title={t("settings.printer")} desc={t("settings.printerHint")}>
              <div className="flex items-center gap-2">
                <select
                  value={settings.printer}
                  disabled={info.status === "checking"}
                  aria-label={t("settings.printer")}
                  onChange={(event) => void change({ printer: event.target.value })}
                  className={`${selectClass} w-[220px]`}
                >
                  <option value="">{t("settings.printerDefault")}</option>
                  {info.status === "checking" ? (
                    <option value="" disabled>
                      {t("settings.printerChecking")}
                    </option>
                  ) : null}
                  {printerOptions.map((printer) => (
                    <option key={printer} value={printer}>
                      {printer}
                    </option>
                  ))}
                </select>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void info.check()}
                  disabled={info.status === "checking"}
                  aria-label={t("settings.printerReload")}
                  title={t("settings.printerReload")}
                  className="h-8 w-8 px-0"
                >
                  <span className={info.status === "checking" ? "animate-spin" : ""}>
                    <Reload />
                  </span>
                </Button>
              </div>
            </Row>

            {info.status === "ready" ? (
              <p className="px-4 pb-2.5 text-[11px] text-ink-3">
                {t("settings.printerFound", { n: info.names.length })}
              </p>
            ) : null}

            {info.status === "failed" ? (
              <div role="alert" className="flex items-start gap-3 px-4 py-3">
                <p className="min-w-0 flex-1 text-[11.5px] leading-snug text-ink-3">
                  <span className="block text-danger">{t("settings.printerFailed")}</span>
                  {info.error ? (
                    <span className="mt-0.5 block break-words font-mono text-[10.5px]">
                      {info.error}
                    </span>
                  ) : null}
                </p>
                <Button variant="secondary" size="sm" onClick={() => void info.check()}>
                  {t("settings.printerRetry")}
                </Button>
              </div>
            ) : null}

            {info.status === "empty" ? (
              <p className="px-4 py-2.5 text-[11.5px] text-ink-3">
                {t("settings.printerNone")}
              </p>
            ) : null}

            {info.demo ? (
              <p className="px-4 py-2.5 text-[11.5px] text-tag-amber">
                {t("settings.printerDemo")}
              </p>
            ) : null}

            <Row title={t("settings.paper")} desc={t("settings.paperHint")}>
              <Seg
                value={settings.paper}
                label={t("settings.paper")}
                options={[
                  { value: "58" as Paper, label: "58 mm" },
                  { value: "80" as Paper, label: "80 mm" },
                ]}
                onChange={(paper) => void change({ paper })}
              />
            </Row>
            <Row title={t("settings.autoprint")} desc={t("settings.autoprintHint")}>
              <Switch
                checked={settings.autoPrint}
                label={t("settings.autoprint")}
                onChange={(autoPrint) => void change({ autoPrint })}
              />
            </Row>
            <Row title={t("settings.test")} desc={t("settings.testHint")}>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => void test()}
                disabled={!settings.printer || printing}
              >
                {printing ? (
                  <span className="animate-spin">
                    <Reload />
                  </span>
                ) : null}
                {t("settings.testPrint")}
              </Button>
            </Row>
          </Group>
        </section>

        <section className="pt-6">
          <Heading>{t("settings.system")}</Heading>
          <Group>
            <Row title={t("settings.lock")} desc={t("settings.lockHint")}>
              <select
                value={settings.lockMinutes}
                aria-label={t("settings.lock")}
                onChange={(event) =>
                  void change({ lockMinutes: Number(event.target.value) })
                }
                className={`${selectClass} w-[150px]`}
              >
                {idle.map((minutes) => (
                  <option key={minutes} value={minutes}>
                    {minutes
                      ? t("settings.lockMinutes", { n: minutes })
                      : t("settings.lockNever")}
                  </option>
                ))}
              </select>
            </Row>
            <Row title={t("settings.startup")} desc={t("settings.startupHint")}>
              <Switch
                checked={settings.startup}
                label={t("settings.startup")}
                onChange={async (startup) => {
                  try {
                    await setAutostart(startup);
                    void change({ startup });
                  } catch {
                    toast(t("toast.desktopOnly"), "error");
                  }
                }}
              />
            </Row>
          </Group>
        </section>

        <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3 text-[11px] text-ink-3">
          <p className="max-w-[300px] leading-relaxed">{t("settings.note")}</p>
        </div>
      </div>
    </div>
  );
}
