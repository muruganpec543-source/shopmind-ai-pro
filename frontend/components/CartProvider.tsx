"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Cart } from "@/lib/types";
import { useAuth } from "./AuthProvider";

const EMPTY: Cart = { items: [], subtotal: 0, item_count: 0 };
type CartCtx = {
  cart: Cart;
  setQuantity: (productId: number, quantity: number) => Promise<void>;
  refresh: () => Promise<void>;
};
const Ctx = createContext<CartCtx>(null as unknown as CartCtx);
export const useCart = () => useContext(Ctx);

export default function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [cart, setCart] = useState<Cart>(EMPTY);

  const refresh = useCallback(async () => {
    if (!user) { setCart(EMPTY); return; }
    try { setCart(await api<Cart>("/cart")); } catch {}
  }, [user]);

  useEffect(() => { refresh(); }, [refresh]);

  const setQuantity = useCallback(async (productId: number, quantity: number) => {
    setCart(await api<Cart>("/cart/items", { method: "PUT", body: { product_id: productId, quantity } }));
  }, []);

  return <Ctx.Provider value={{ cart, setQuantity, refresh }}>{children}</Ctx.Provider>;
}
