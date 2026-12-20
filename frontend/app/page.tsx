"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import type { Category, Page, Product } from "@/lib/types";
import { card, CHIP_COLORS, input, money } from "@/lib/ui";
import { useStore } from "@/components/StoreProvider";
import AddToCart from "@/components/AddToCart";
import Pagination from "@/components/Pagination";
import ProductImage from "@/components/ProductImage";
import Features from "@/components/Features";
import { useAuth } from "@/components/AuthProvider";

export default function Catalog() {
  const { store } = useStore();
  const { loginDemo } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<Page<Product> | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [q, setQ] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [sort, setSort] = useState("newest");
  const [inStock, setInStock] = useState(false);
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const [demoBusy, setDemoBusy] = useState(false);
  const [demoError, setDemoError] = useState("");

  useEffect(() => {
    if (!store) return;
    setCategoryId("");
    api<Category[]>(`/stores/${store.id}/categories`).then(setCategories).catch(() => {});
  }, [store]);

  useEffect(() => { setPage(1); }, [store, q, categoryId, sort, inStock]);

  useEffect(() => {
    if (!store) return;
    const params = new URLSearchParams({ store_id: String(store.id), sort, page: String(page), page_size: "12" });
    if (q.trim()) params.set("q", q.trim());
    if (categoryId) params.set("category_id", categoryId);
    if (inStock) params.set("in_stock", "true");
    const t = setTimeout(() => {
      api<Page<Product>>(`/products?${params}`).then((d) => { setData(d); setError(""); }).catch((e) => setError(e.message));
    }, 250);
    return () => clearTimeout(t);
  }, [store, q, categoryId, sort, inStock, page]);

  const chip = "rounded-full px-4 py-2 text-sm font-semibold transition";

  async function tryDemo() {
    setDemoBusy(true); setDemoError("");
    try { await loginDemo(); router.push("/chat"); }
    catch (err) { setDemoError((err as Error).message); }
    finally { setDemoBusy(false); }
  }

  return (
    <div>
      <section className="relative mb-8 overflow-hidden rounded-2xl bg-slate-950 text-white shadow-xl shadow-slate-200">
        <div className="absolute inset-0 opacity-20 professional-grid" />
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-emerald-500/30 blur-3xl" />
        <div className="relative max-w-2xl p-8 md:p-12">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-emerald-400">Welcome to</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight md:text-5xl">{store?.name ?? "ShopMind AI"}</h1>
          <p className="mt-4 max-w-xl text-base leading-7 text-slate-300">{store?.description || "Smart shopping, powered by AI agents."}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/chat" className="inline-flex rounded-lg bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-950/30 transition hover:bg-emerald-400">
              Ask our AI assistant
            </Link>
            <button type="button" onClick={tryDemo} disabled={demoBusy}
              className="inline-flex rounded-lg border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-60">
              {demoBusy ? "Opening demo..." : "Try demo — no account needed"}
            </button>
          </div>
          {demoError && <p role="alert" className="mt-3 text-sm text-rose-300">{demoError}</p>}
        </div>
      </section>

      <Features />

      <h2 className="mb-3 text-xl font-extrabold">Shop by category</h2>
      <div className="mb-4 flex flex-wrap gap-2">
        <button className={`${chip} ${categoryId === "" ? "bg-slate-900 text-white shadow" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}
          onClick={() => setCategoryId("")}>All</button>
        {categories.map((c, i) => (
          <button key={c.id} onClick={() => setCategoryId(String(c.id))}
            className={`${chip} ${String(c.id) === categoryId ? "bg-slate-900 text-white shadow" : CHIP_COLORS[i % CHIP_COLORS.length]}`}>
            {c.name}
          </button>
        ))}
      </div>

      <div className="mb-6 grid gap-3 sm:grid-cols-4">
        <input className={`${input} sm:col-span-2`} placeholder="Search products..." value={q} onChange={(e) => setQ(e.target.value)} />
        <select className={input} value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="newest">Newest</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
          <option value="name">Name</option>
        </select>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={inStock} onChange={(e) => setInStock(e.target.checked)} /> In stock only
        </label>
      </div>

      {error && <p className="mb-4 text-red-600">{error}</p>}
      {data && data.items.length === 0 && <p className="text-gray-500">No products found.</p>}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {data?.items.map((p) => (
          <div key={p.id} className={`${card} group flex flex-col hover:-translate-y-1`}>
            <Link href={`/products/${p.id}`} className="relative block overflow-hidden rounded-xl">
              <ProductImage product={p} className="h-48 w-full transition duration-300 group-hover:scale-105" />
              {p.stock > 0 && p.stock <= 5 && (
                <span className="absolute left-2 top-2 rounded-full bg-amber-400 px-2 py-0.5 text-xs font-bold text-amber-950">Only {p.stock} left</span>
              )}
              {p.stock === 0 && <span className="absolute left-2 top-2 rounded-full bg-gray-800 px-2 py-0.5 text-xs font-bold text-white">Sold out</span>}
            </Link>
            <Link href={`/products/${p.id}`} className="mt-4 font-semibold text-slate-900 hover:text-emerald-700">{p.name}</Link>
            <p className="flex-1 text-sm text-gray-500 line-clamp-2">{p.description}</p>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-lg font-bold text-slate-900">{money(p.price)}</span>
              <span className="text-xs text-gray-400">{p.stock > 0 ? "In stock" : ""}</span>
            </div>
            <AddToCart product={p} className="mt-3" />
          </div>
        ))}
      </div>
      {data && <Pagination page={data.page} pages={data.pages} onChange={setPage} />}
    </div>
  );
}
