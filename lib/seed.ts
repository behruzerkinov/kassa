import type { Product } from "./types";

const product = (
  id: string,
  name: string,
  som: number,
  category: string,
  stock: number,
  barcode: string,
): Product => ({ id, name, priceCents: som * 100, category, stock, barcode });

export const seedProducts = (): Product[] => [
  product("espresso", "Espresso", 18_000, "Coffee", 99, "4780001000019"),
  product("americano", "Americano", 22_000, "Coffee", 99, "4780001000026"),
  product("cappuccino", "Cappuccino", 24_000, "Coffee", 99, "4780001000033"),
  product("latte", "Latte", 26_000, "Coffee", 99, "4780001000040"),
  product("flat-white", "Flat White", 25_000, "Coffee", 99, "4780001000057"),
  product("water", "Still Water", 8_000, "Drinks", 40, "4780001000064"),
  product("sparkling", "Sparkling Water", 9_000, "Drinks", 40, "4780001000071"),
  product("orange-juice", "Orange Juice", 15_000, "Drinks", 24, "4780001000088"),
  product("iced-tea", "Iced Tea", 14_000, "Drinks", 24, "4780001000095"),
  product("croissant", "Croissant", 18_000, "Bakery", 18, "4780001000101"),
  product("almond-croissant", "Almond Croissant", 22_000, "Bakery", 12, "4780001000118"),
  product("cinnamon-bun", "Cinnamon Bun", 20_000, "Bakery", 3, "4780001000125"),
];

/**
 * Catalogs seeded in euros have no barcode: lift those rows to the soʻm prices
 * above, keeping stock. Returns null when nothing needed changing.
 */
export function upgradeCatalog(products: Product[]): Product[] | null {
  const seeds = new Map(seedProducts().map((seed) => [seed.id, seed]));
  let changed = false;

  const next = products.map((product) => {
    const seed = seeds.get(product.id);
    if (
      !seed ||
      (product.barcode === seed.barcode && product.priceCents === seed.priceCents)
    ) {
      return product;
    }
    changed = true;
    return {
      ...product,
      name: seed.name,
      priceCents: seed.priceCents,
      category: seed.category,
      barcode: seed.barcode,
    };
  });

  return changed ? next : null;
}
