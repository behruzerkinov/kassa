"use client";

import { useState } from "react";
import { Cart } from "@/components/register/cart";
import { Payment } from "@/components/register/payment";
import { Products } from "@/components/register/products";
import { Receipt } from "@/components/receipt";
import type { Sale } from "@/lib/types";

export default function RegisterPage() {
  const [lastSale, setLastSale] = useState<Sale | null>(null);

  return (
    <>
      <div className="flex h-full">
        <section className="flex min-w-0 flex-1 flex-col bg-canvas">
          <Products />
        </section>
        <aside className="flex w-[340px] shrink-0 flex-col border-l border-line bg-chrome">
          <Cart />
          <Payment onCharged={setLastSale} />
        </aside>
      </div>
      <Receipt sale={lastSale} onClose={() => setLastSale(null)} />
    </>
  );
}
