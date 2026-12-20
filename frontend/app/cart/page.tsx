"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";
import type { Order } from "@/lib/types";
import { btnGhost, btnPrimary, card, input, money } from "@/lib/ui";
import RequireAuth from "@/components/RequireAuth";
import ProductImage from "@/components/ProductImage";
import { useCart } from "@/components/CartProvider";

function CartView() {
  const { cart, setQuantity, refresh } = useCart();
  const router = useRouter();
  const [address, setAddress] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const storeCount = new Set(cart.items.map((l) => l.product.store_id)).size;

  async function change(id: number, qty: number) {
    setError("");
    try { await setQuantity(id, qty); } catch (e) { setError((e as Error).message); }
  }

  async function checkout(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      await api<Order[]>("/orders/checkout", { method: "POST", body: { shipping_address: address } });
      await refresh();
      router.push("/orders");
    } catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }

  if (cart.items.length === 0) return <p className="text-gray-500">Your cart is empty.</p>;

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-3 lg:col-span-2">
        <h1 className="text-xl font-bold">Your cart</h1>
        {cart.items.map((l) => (
          <div key={l.product.id} className={`${card} flex items-center gap-4`}>
            <ProductImage product={l.product} className="h-16 w-16 rounded-xl text-2xl" />
            <div className="flex-1">
              <p className="font-semibold">{l.product.name}</p>
              <p className="text-sm text-gray-500">{money(l.product.price)} each</p>
            </div>
            <input
              type="number" min={1} max={l.product.stock} value={l.quantity} className={`${input} w-20`}
              onChange={(e) => change(l.product.id, Math.max(1, Math.min(Number(e.target.value) || 1, l.product.stock)))}
            />
            <span className="w-24 text-right font-medium">{money(l.line_total)}</span>
            <button className={btnGhost} onClick={() => change(l.product.id, 0)}>Remove</button>
          </div>
        ))}
      </div>

      <form onSubmit={checkout} className={`${card} h-fit space-y-3`}>
        <h2 className="font-semibold">Checkout</h2>
        <textarea className={input} rows={3} placeholder="Shipping address" value={address}
          onChange={(e) => setAddress(e.target.value)} required minLength={8} />
        <div className="flex justify-between text-lg font-bold"><span>Total</span><span>{money(cart.subtotal)}</span></div>
        {storeCount > 1 && <p className="text-xs text-gray-500">Items from {storeCount} stores will be placed as separate orders.</p>}
        <button className={`${btnPrimary} w-full`} disabled={busy}>{busy ? "Placing order..." : "Place order"}</button>
        <p className="text-xs text-gray-500">Payment is not processed in this version.</p>
        {error && <p className="text-sm text-red-600">{error}</p>}
      </form>
    </div>
  );
}

export default function CartPage() {
  return <RequireAuth><CartView /></RequireAuth>;
}
