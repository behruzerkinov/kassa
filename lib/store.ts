import { useSyncExternalStore } from "react";
import { getDb } from "./db";
import { localeOf, translate, type MsgKey } from "./i18n";
import { format, totals } from "./money";
import { isDesktop, printReceipt } from "./printers";
import { receiptLines } from "./receipt-lines";
import { seedProducts, upgradeCatalog } from "./seed";
import {
  METHODS,
  type CartLine,
  type PaymentMethod,
  type Product,
  type Sale,
  type SalePayment,
  type Settings,
} from "./types";

export const DEFAULT_SETTINGS: Settings = {
  storeName: "Kassa",
  currency: "soʻm",
  currencyPos: "after",
  taxPercent: 10,
  locale: "uz",
  methods: [...METHODS],
  printer: "",
  paper: "80",
  autoPrint: false,
  lockMinutes: 0,
  startup: false,
};

const normalizeSettings = (raw: Partial<Settings> | null): Settings => {
  const merged = { ...DEFAULT_SETTINGS, ...(raw ?? {}) };
  const methods = Array.isArray(merged.methods)
    ? METHODS.filter((method) => merged.methods.includes(method))
    : [];
  const tax = Number(merged.taxPercent);
  const lock = Number(merged.lockMinutes);

  return {
    ...merged,
    locale: localeOf(merged),
    printer: typeof merged.printer === "string" ? merged.printer : "",
    currencyPos: merged.currencyPos === "before" ? "before" : "after",
    paper: merged.paper === "58" ? "58" : "80",
    autoPrint: merged.autoPrint === true,
    startup: merged.startup === true,
    taxPercent: Number.isFinite(tax) ? Math.min(Math.max(Math.round(tax), 0), 50) : 0,
    lockMinutes: [0, 1, 3, 5, 10, 15, 30].includes(lock) ? lock : 0,
    methods: methods.length ? methods : [...METHODS],
  };
};

export type Toast = { id: number; text: string; tone: "ok" | "error" };

export type State = {
  ready: boolean;
  products: Product[];
  sales: Sale[];
  cart: CartLine[];
  settings: Settings;
  toast?: Toast;
};

let state: State = {
  ready: false,
  products: [],
  sales: [],
  cart: [],
  settings: DEFAULT_SETTINGS,
};

const listeners = new Set<() => void>();

const set = (patch: Partial<State>) => {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
};

let toastTimer: ReturnType<typeof setTimeout> | undefined;

function toast(text: string, tone: Toast["tone"] = "ok") {
  set({ toast: { id: Date.now(), text, tone } });
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => set({ toast: undefined }), tone === "error" ? 3600 : 2200);
}

/** Translate with the locale the store is currently running in, then toast it. */
const say = (key: MsgKey, vars?: Record<string, string | number>) =>
  toast(translate(localeOf(state.settings), key, vars), "error");

const store = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  get: () => state,
};

export const useStore = () => useSyncExternalStore(store.subscribe, store.get, store.get);

let booting: Promise<void> | null = null;

export function init() {
  if (state.ready) return Promise.resolve();
  booting ??= (async () => {
    try {
      const db = await getDb();
      const [products, sales, saved] = await Promise.all([
        db.loadProducts(),
        db.loadSales(),
        db.loadSettings(),
      ]);

      let catalog = products;
      if (!catalog.length) {
        catalog = seedProducts();
        await db.seedProducts(catalog);
      }

      // Installs from the euro version: lift seed rows to soʻm prices and barcodes once.
      const upgraded = upgradeCatalog(catalog);
      if (upgraded) {
        catalog = upgraded;
        await db.upsertProducts(catalog);
      }

      const settings = normalizeSettings(saved);
      if (saved?.currency === "€") {
        settings.currency = DEFAULT_SETTINGS.currency;
        await db.saveSettings(settings);
      }

      set({ ready: true, products: catalog, sales, settings });
    } catch {
      set({ ready: true, products: seedProducts(), sales: [] });
      say("toast.storage");
    }
  })();
  return booting;
}

export function add(productId: string) {
  const product = state.products.find((item) => item.id === productId);
  if (!product) return;

  const line = state.cart.find((item) => item.productId === productId);
  if (line) {
    setQty(productId, line.qty + 1);
    return;
  }

  if (product.stock < 1) {
    say("toast.outOfStock", { name: product.name });
    return;
  }

  set({
    cart: [
      ...state.cart,
      { productId: product.id, name: product.name, priceCents: product.priceCents, qty: 1 },
    ],
  });
}

export function setQty(productId: string, qty: number) {
  const line = state.cart.find((item) => item.productId === productId);
  if (!line) return;

  if (qty <= 0) {
    set({ cart: state.cart.filter((item) => item.productId !== productId) });
    return;
  }

  const stock = state.products.find((item) => item.id === productId)?.stock ?? qty;
  set({
    cart: state.cart.map((item) =>
      item.productId === productId ? { ...item, qty: Math.min(qty, stock) } : item,
    ),
  });
}

export function remove(productId: string) {
  set({ cart: state.cart.filter((item) => item.productId !== productId) });
}

export function clearCart() {
  set({ cart: [] });
}

export async function checkout(input: {
  method: PaymentMethod;
  receivedCents: number;
  /** Part of the bill the customer pays by card when splitting cash + card. */
  cardCents?: number;
}) {
  const lines = state.cart;
  if (!lines.length) return null;

  const { subtotal, tax, total } = totals(lines, state.settings.taxPercent);
  const split = input.method === "cash" ? Math.min(Math.max(input.cardCents ?? 0, 0), total) : 0;
  const cashDue = total - split;
  const received = input.method === "cash" ? input.receivedCents : total;

  // Short cash never charges: the register asks for the rest instead.
  if (received < cashDue) {
    toast(
      translate(localeOf(state.settings), "toast.short", {
        amount: format(cashDue - received, state.settings),
      }),
      "error",
    );
    return null;
  }

  const payments: SalePayment[] = split
    ? [
        { method: "cash", amountCents: cashDue },
        { method: "card", amountCents: split },
      ]
    : [{ method: input.method, amountCents: total }];
  const changeCents = received - cashDue;

  const sale: Sale = {
    id: `K-${Date.now().toString(36).slice(-5).toUpperCase()}`,
    createdAt: Date.now(),
    subtotalCents: subtotal,
    taxCents: tax,
    totalCents: total,
    method: input.method,
    receivedCents: received,
    changeCents,
    payments,
    items: lines.map((line) => ({
      name: line.name,
      priceCents: line.priceCents,
      qty: line.qty,
    })),
  };

  const qty = new Map(lines.map((line) => [line.productId, line.qty]));
  const sold = state.products
    .filter((product) => qty.has(product.id))
    .map((product) => ({
      ...product,
      stock: Math.max(0, product.stock - (qty.get(product.id) ?? 0)),
    }));

  const previous = state;

  // Optimistic: the sale is on screen before anything touches disk.
  set({
    cart: [],
    sales: [sale, ...state.sales],
    products: state.products.map(
      (product) => sold.find((next) => next.id === product.id) ?? product,
    ),
  });

  try {
    const db = await getDb();
    await db.saveSale(sale, sold);
  } catch {
    set({ cart: previous.cart, sales: previous.sales, products: previous.products });
    say("toast.saleNotSaved");
    return null;
  }

  if (state.settings.autoPrint && state.settings.printer && isDesktop()) {
    void printReceipt(
      state.settings.printer,
      state.settings.paper,
      receiptLines(sale, state.settings),
    ).catch(() => say("toast.printFailed"));
  }

  return sale;
}

export async function saveSettings(patch: Partial<Settings>) {
  const previous = state.settings;
  const settings = normalizeSettings({ ...previous, ...patch });
  set({ settings });

  try {
    await (await getDb()).saveSettings(settings);
    return true;
  } catch {
    set({ settings: previous });
    toast(translate(localeOf(previous), "toast.settingsNotSaved"), "error");
    return false;
  }
}

export { toast };
