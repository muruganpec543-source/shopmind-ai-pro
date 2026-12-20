"use client";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Product } from "@/lib/types";
import { card, money } from "@/lib/ui";
import AddToCart from "@/components/AddToCart";
import ProductImage from "@/components/ProductImage";

export default function ProductPage() {
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Product>(`/products/${id}`).then(setProduct).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <p className="text-red-600">{error}</p>;
  if (!product) return <p className="text-gray-500">Loading...</p>;

  return (
    <div className={`${card} grid gap-8 md:grid-cols-2`}>
      <ProductImage product={product} className="h-80 w-full rounded-2xl" />
      <div className="flex flex-col justify-center">
        <h1 className="text-3xl font-extrabold">{product.name}</h1>
        <p className="mt-3 w-fit rounded-full bg-gradient-to-r from-emerald-400 to-teal-500 px-4 py-1 text-xl font-bold text-white">{money(product.price)}</p>
        <p className="mt-4 text-gray-600">{product.description}</p>
        <p className={`mt-3 text-sm font-semibold ${product.stock > 0 ? "text-emerald-600" : "text-rose-600"}`}>
          {product.stock > 0 ? `✓ ${product.stock} in stock` : "Out of stock"}
        </p>
        <AddToCart product={product} className="mt-5 max-w-xs" />
      </div>
    </div>
  );
}
