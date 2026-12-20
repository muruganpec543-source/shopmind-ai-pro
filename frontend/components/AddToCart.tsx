"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Product } from "@/lib/types";
import { btnPrimary } from "@/lib/ui";
import { useAuth } from "./AuthProvider";
import { useCart } from "./CartProvider";

export default function AddToCart({ product, className = "" }: { product: Product; className?: string }) {
  const { user } = useAuth();
  const { cart, setQuantity } = useCart();
  const router = useRouter();
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState("");

  async function add() {
    if (!user) return router.push("/login");
    setState("busy"); setError("");
    try {
      const current = cart.items.find((l) => l.product.id === product.id)?.quantity ?? 0;
      await setQuantity(product.id, current + 1);
      setState("done");
      setTimeout(() => setState("idle"), 1200);
    } catch (e) { setError((e as Error).message); setState("idle"); }
  }

  return (
    <div className={className}>
      <button onClick={add} disabled={product.stock === 0 || state === "busy"} className={`${btnPrimary} w-full`}>
        {product.stock === 0 ? "Out of stock" : state === "done" ? "Added ✓" : "Add to cart"}
      </button>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
