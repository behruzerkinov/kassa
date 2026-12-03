import type { Locale } from "./i18n";

export const METHODS = ["cash", "card", "click", "payme", "uzum"] as const;

export type PaymentMethod = (typeof METHODS)[number];

export type Product = {
  id: string;
  name: string;
  priceCents: number;
  category: string;
  stock: number;
  barcode: string;
};

export type CartLine = {
  productId: string;
  name: string;
  priceCents: number;
  qty: number;
};

export type SaleItem = {
  name: string;
  priceCents: number;
  qty: number;
};

export type SalePayment = {
  method: PaymentMethod;
  amountCents: number;
};

export type Sale = {
  id: string;
  createdAt: number;
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
  method: PaymentMethod;
  receivedCents: number;
  changeCents: number;
  /** One entry for a normal sale, two for cash + card. */
  payments: SalePayment[];
  items: SaleItem[];
};

export type Settings = {
  storeName: string;
  currency: string;
  currencyPos: "before" | "after";
  taxPercent: number;
  locale: Locale;
  methods: PaymentMethod[];
  printer: string;
  paper: "58" | "80";
  autoPrint: boolean;
  lockMinutes: number;
  startup: boolean;
};

export type Paper = Settings["paper"];
