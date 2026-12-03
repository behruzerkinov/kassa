import { localeTag, type Locale } from "./i18n";
import type { CartLine } from "./types";

export type MoneyStyle = {
  currency: string;
  currencyPos: "before" | "after";
  locale: Locale;
};

/** 18 000 soʻm, € 12.50; grouping and decimals follow the locale. */
export const format = (cents: number, settings: MoneyStyle) => {
  const body = new Intl.NumberFormat(localeTag(settings.locale), {
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);

  const currency = settings.currency.trim();
  if (!currency) return body;
  return settings.currencyPos === "before" ? `${currency} ${body}` : `${body} ${currency}`;
};

/** What the cashier types into the cash field: 18000 or 12.50. */
export const toAmount = (cents: number) =>
  cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2);

export const toCents = (input: string) => {
  const n = Number(input.replace(",", ".").replace(/[^\d.]/g, ""));
  return Number.isFinite(n) ? Math.max(0, Math.round(n * 100)) : 0;
};

export const totals = (lines: CartLine[], taxPercent: number) => {
  const subtotal = lines.reduce((sum, line) => sum + line.priceCents * line.qty, 0);
  const tax = Math.round((subtotal * taxPercent) / 100);
  return { subtotal, tax, total: subtotal + tax };
};

export const time = (ts: number) =>
  new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export const isToday = (ts: number) =>
  new Date(ts).toDateString() === new Date().toDateString();
