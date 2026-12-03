import { isDesktop } from "./desktop";
import type { PaymentMethod, Product, Sale, SalePayment, Settings } from "./types";

export type Db = {
  loadProducts(): Promise<Product[]>;
  seedProducts(products: Product[]): Promise<void>;
  upsertProducts(products: Product[]): Promise<void>;
  loadSales(): Promise<Sale[]>;
  loadSettings(): Promise<Settings | null>;
  saveSettings(settings: Settings): Promise<void>;
  saveSale(sale: Sale, products: Product[]): Promise<void>;
};

async function tauriDb(): Promise<Db> {
  const { default: Database } = await import("@tauri-apps/plugin-sql");
  const db = await Database.load("sqlite:kassa.db");

  type SaleRow = {
    id: string;
    createdAt: number;
    subtotalCents: number;
    taxCents: number;
    totalCents: number;
    method: PaymentMethod;
    receivedCents: number;
    changeCents: number;
    payments: string;
  };
  type ItemRow = { saleId: string; name: string; priceCents: number; qty: number };

  return {
    loadProducts: () =>
      db.select<Product[]>(
        "select id, name, price_cents as priceCents, category, stock, barcode from products where archived = 0 order by category, name",
      ),

    async seedProducts(products) {
      for (const p of products) {
        await db.execute(
          "insert or ignore into products (id, name, price_cents, category, stock, barcode) values ($1, $2, $3, $4, $5, $6)",
          [p.id, p.name, p.priceCents, p.category, p.stock, p.barcode],
        );
      }
    },

    async upsertProducts(products) {
      for (const p of products) {
        await db.execute(
          "insert into products (id, name, price_cents, category, stock, barcode) values ($1, $2, $3, $4, $5, $6) on conflict(id) do update set name = excluded.name, price_cents = excluded.price_cents, category = excluded.category, barcode = excluded.barcode",
          [p.id, p.name, p.priceCents, p.category, p.stock, p.barcode],
        );
      }
    },

    async loadSales() {
      const sales = await db.select<SaleRow[]>(
        "select id, created_at as createdAt, subtotal_cents as subtotalCents, tax_cents as taxCents, total_cents as totalCents, method, received_cents as receivedCents, change_cents as changeCents, payments from sales order by created_at desc limit 200",
      );
      const items = await db.select<ItemRow[]>(
        "select sale_id as saleId, name, price_cents as priceCents, qty from sale_items",
      );
      return sales.map((sale) => {
        const { payments, ...rest } = sale;
        let split: SalePayment[] = [];
        try {
          split = JSON.parse(payments || "[]") as SalePayment[];
        } catch {
          split = [];
        }
        return {
          ...rest,
          // Sales written before cash + card existed only stored one method.
          payments: split.length ? split : [{ method: sale.method, amountCents: sale.totalCents }],
          items: items
            .filter((item) => item.saleId === sale.id)
            .map(({ name, priceCents, qty }) => ({ name, priceCents, qty })),
        };
      });
    },

    async loadSettings() {
      const rows = await db.select<{ value: string }[]>(
        "select value from settings where key = 'settings'",
      );
      return rows[0] ? (JSON.parse(rows[0].value) as Settings) : null;
    },

    saveSettings: async (settings) => {
      await db.execute(
        "insert into settings (key, value) values ('settings', $1) on conflict(key) do update set value = excluded.value",
        [JSON.stringify(settings)],
      );
    },

    async saveSale(sale, products) {
      await db.execute(
        "insert into sales (id, created_at, subtotal_cents, tax_cents, total_cents, method, received_cents, change_cents, payments) values ($1, $2, $3, $4, $5, $6, $7, $8, $9)",
        [
          sale.id,
          sale.createdAt,
          sale.subtotalCents,
          sale.taxCents,
          sale.totalCents,
          sale.method,
          sale.receivedCents,
          sale.changeCents,
          JSON.stringify(sale.payments),
        ],
      );
      for (const item of sale.items) {
        await db.execute(
          "insert into sale_items (sale_id, name, price_cents, qty) values ($1, $2, $3, $4)",
          [sale.id, item.name, item.priceCents, item.qty],
        );
      }
      for (const p of products) {
        await db.execute("update products set stock = $1 where id = $2", [p.stock, p.id]);
      }
    },
  };
}

function localDb(): Db {
  const read = <T,>(key: string, fallback: T): T => {
    try {
      return JSON.parse(localStorage.getItem(`kassa.${key}`) ?? "") as T;
    } catch {
      return fallback;
    }
  };
  const write = (key: string, value: unknown) =>
    localStorage.setItem(`kassa.${key}`, JSON.stringify(value));

  return {
    loadProducts: async () => read<Product[]>("products", []),

    async seedProducts(products) {
      write("products", products);
    },

    async upsertProducts(products) {
      const stored = read<Product[]>("products", []);
      write("products", [
        ...stored.map((p) => products.find((next) => next.id === p.id) ?? p),
        ...products.filter((p) => !stored.some((next) => next.id === p.id)),
      ]);
    },

    loadSales: async () =>
      read<Sale[]>("sales", []).sort((a, b) => b.createdAt - a.createdAt),

    loadSettings: async () => read<Settings | null>("settings", null),

    async saveSettings(settings) {
      write("settings", settings);
    },

    async saveSale(sale, products) {
      write("sales", [sale, ...read<Sale[]>("sales", [])]);
      const all = read<Product[]>("products", []).map(
        (p) => products.find((next) => next.id === p.id) ?? p,
      );
      write("products", all);
    },
  };
}

let pending: Promise<Db> | null = null;

export const getDb = () =>
  (pending ??= isDesktop() ? tauriDb() : Promise.resolve(localDb()));
