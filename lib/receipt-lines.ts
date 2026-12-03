import { localeOf, translate, type MsgKey } from "./i18n";
import { format, time } from "./money";
import type { Sale, Settings } from "./types";

const columns = (paper: string) => (paper === "58" ? 32 : 42);

const row = (left: string, right: string, width: number) => {
  const room = Math.max(1, width - right.length - 1);
  const cut = left.length > room ? `${left.slice(0, room - 1)}…` : left;
  return `${cut}${" ".repeat(Math.max(0, width - cut.length - right.length))}${right}`;
};

/** Fixed-width lines for a thermal receipt at the chosen paper width. */
export function receiptLines(sale: Sale, settings: Settings) {
  const t = (key: MsgKey, vars?: Record<string, string | number>) =>
    translate(localeOf(settings), key, vars);
  const money = (cents: number) => format(cents, settings);
  const width = columns(settings.paper);
  const lines = [settings.storeName, row(time(sale.createdAt), sale.id, width)];
  lines.push("-".repeat(width));

  for (const item of sale.items) {
    lines.push(row(`${item.qty} x ${item.name}`, money(item.priceCents * item.qty), width));
  }

  lines.push("-".repeat(width));
  lines.push(row(t("cart.subtotal"), money(sale.subtotalCents), width));
  lines.push(row(t("cart.tax", { n: settings.taxPercent }), money(sale.taxCents), width));
  lines.push(row(t("cart.total"), money(sale.totalCents), width));
  const payments = sale.payments ?? [];
  if (payments.length > 1) {
    for (const payment of payments) {
      lines.push(row(t(`payment.${payment.method}`), money(payment.amountCents), width));
    }
  }
  if (sale.method === "cash") {
    lines.push(row(t("receipt.received"), money(sale.receivedCents), width));
    lines.push(row(t("receipt.change"), money(sale.changeCents), width));
  }

  return lines;
}

export function testLines(settings: Settings) {
  const width = columns(settings.paper);
  return [
    settings.storeName,
    translate(localeOf(settings), "settings.test"),
    `${settings.paper} mm`,
    time(Date.now()),
    "-".repeat(width),
    row(translate(localeOf(settings), "cart.total"), format(1_250_000, settings), width),
  ];
}
