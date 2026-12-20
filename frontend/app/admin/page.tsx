"use client";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Category, Order, Page, Product, Stats } from "@/lib/types";
import { btnDanger, btnGhost, btnPrimary, card, input, money, STATUS_STYLE } from "@/lib/ui";
import RequireAuth from "@/components/RequireAuth";
import { useAuth } from "@/components/AuthProvider";
import { useStore } from "@/components/StoreProvider";
import Pagination from "@/components/Pagination";
import ProductImage from "@/components/ProductImage";

const NEXT_STATUS: Record<string, string[]> = {
  pending: ["confirmed", "cancelled"], confirmed: ["shipped", "cancelled"], shipped: ["delivered"], delivered: [], cancelled: [],
};

function Overview({ storeId }: { storeId: number }) {
  const [stats, setStats] = useState<Stats | null>(null);
  useEffect(() => { api<Stats>(`/admin/stats?store_id=${storeId}`).then(setStats).catch(() => {}); }, [storeId]);
  if (!stats) return <p className="text-gray-500">Loading...</p>;
  const tiles = [["Products", stats.products], ["Orders", stats.orders], ["Pending", stats.pending_orders], ["Revenue", money(stats.revenue)]];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {tiles.map(([label, value], i) => (
          <div key={label as string} className={`rounded-2xl bg-gradient-to-br p-4 text-white shadow-md ${["from-indigo-500 to-purple-500", "from-pink-500 to-rose-500", "from-amber-400 to-orange-500", "from-emerald-500 to-teal-500"][i]}`}>
            <p className="text-xs opacity-80">{label}</p><p className="text-2xl font-bold">{value}</p>
          </div>
        ))}
      </div>
      <div className={card}>
        <h3 className="mb-2 font-semibold">Low stock</h3>
        {stats.low_stock.length === 0 ? <p className="text-sm text-gray-500">Everything is well stocked.</p> : (
          <ul className="text-sm">{stats.low_stock.map((p) => <li key={p.id} className="flex justify-between py-1"><span>{p.name}</span><span className="text-amber-600">{p.stock} left</span></li>)}</ul>
        )}
      </div>
    </div>
  );
}

function Products({ storeId }: { storeId: number }) {
  const [data, setData] = useState<Page<Product> | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", description: "", price: "", stock: "", category_id: "", image_url: "" });

  const load = useCallback(() => {
    api<Page<Product>>(`/products?store_id=${storeId}&page=${page}&page_size=10`).then(setData).catch((e) => setError(e.message));
  }, [storeId, page]);
  useEffect(load, [load]);
  useEffect(() => { api<Category[]>(`/stores/${storeId}/categories`).then(setCategories).catch(() => {}); }, [storeId]);

  async function create(e: React.FormEvent) {
    e.preventDefault(); setError("");
    try {
      await api("/products", { method: "POST", body: {
        store_id: storeId, name: form.name, description: form.description, price: Number(form.price),
        stock: Number(form.stock), image_url: form.image_url, category_id: form.category_id ? Number(form.category_id) : null,
      } });
      setForm({ name: "", description: "", price: "", stock: "", category_id: "", image_url: "" });
      load();
    } catch (err) { setError((err as Error).message); }
  }

  async function updateStock(p: Product) {
    const value = prompt(`New stock for ${p.name}`, String(p.stock));
    if (value === null || value.trim() === "" || Number.isNaN(Number(value))) return;
    try { await api(`/products/${p.id}`, { method: "PATCH", body: { stock: Number(value) } }); load(); }
    catch (err) { setError((err as Error).message); }
  }

  async function archive(p: Product) {
    if (!confirm(`Archive ${p.name}? It will be hidden from the store.`)) return;
    try { await api(`/products/${p.id}`, { method: "DELETE" }); load(); }
    catch (err) { setError((err as Error).message); }
  }

  return (
    <div className="space-y-4">
      {error && <p className="text-red-600">{error}</p>}
      <form onSubmit={create} className={`${card} grid gap-2 md:grid-cols-6`}>
        <input className={`${input} md:col-span-2`} placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required minLength={2} />
        <input className={input} type="number" step="0.01" min="0.01" placeholder="Price" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
        <input className={input} type="number" min="0" placeholder="Stock" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} required />
        <select className={input} value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
          <option value="">No category</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <button className={btnPrimary}>Add product</button>
        <input className={`${input} md:col-span-3`} placeholder="Image URL (optional)" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} />
        <input className={`${input} md:col-span-3`} placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      </form>

      <div className={`${card} overflow-x-auto p-0`}>
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
            <tr><th className="p-3">Product</th><th className="p-3">Price</th><th className="p-3">Stock</th><th className="p-3" /></tr>
          </thead>
          <tbody>
            {data?.items.map((p) => (
              <tr key={p.id} className="border-t">
                <td className="flex items-center gap-3 p-3"><ProductImage product={p} className="h-10 w-10 rounded-lg text-lg" />{p.name}</td>
                <td className="p-3">{money(p.price)}</td>
                <td className={`p-3 ${p.stock <= 5 ? "text-amber-600" : ""}`}>{p.stock}</td>
                <td className="flex justify-end gap-2 p-3">
                  <button className={btnGhost} onClick={() => updateStock(p)}>Edit stock</button>
                  <button className={btnDanger} onClick={() => archive(p)}>Archive</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data && <Pagination page={data.page} pages={data.pages} onChange={setPage} />}
    </div>
  );
}

function Orders({ storeId }: { storeId: number }) {
  const [data, setData] = useState<Page<Order> | null>(null);
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    const params = new URLSearchParams({ store_id: String(storeId), page: String(page) });
    if (filter) params.set("status", filter);
    api<Page<Order>>(`/admin/orders?${params}`).then(setData).catch((e) => setError(e.message));
  }, [storeId, page, filter]);
  useEffect(load, [load]);
  useEffect(() => { setPage(1); }, [filter, storeId]);

  async function move(id: number, status: string) {
    setError("");
    try { await api(`/admin/orders/${id}/status`, { method: "PATCH", body: { status } }); load(); }
    catch (e) { setError((e as Error).message); }
  }

  return (
    <div className="space-y-3">
      <select className={`${input} max-w-xs`} value={filter} onChange={(e) => setFilter(e.target.value)}>
        <option value="">All statuses</option>
        {Object.keys(NEXT_STATUS).map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
      {error && <p className="text-red-600">{error}</p>}
      {data?.items.length === 0 && <p className="text-gray-500">No orders.</p>}
      {data?.items.map((o) => (
        <div key={o.id} className={card}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-semibold">Order #{o.id}</span>
              <span className="ml-2 text-sm text-gray-500">{o.customer_name} · {o.customer_email}</span>
            </div>
            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[o.status] ?? ""}`}>{o.status}</span>
          </div>
          <ul className="mt-2 text-sm text-gray-700">{o.items.map((i) => <li key={i.product_id}>{i.quantity} × {i.product_name}</li>)}</ul>
          <p className="mt-1 text-xs text-gray-500">Ship to: {o.shipping_address}</p>
          <div className="mt-3 flex items-center justify-between">
            <span className="font-bold">{money(o.total)}</span>
            <div className="flex gap-2">
              {NEXT_STATUS[o.status]?.map((s) => (
                <button key={s} className={s === "cancelled" ? btnDanger : btnGhost} onClick={() => move(o.id, s)}>Mark {s}</button>
              ))}
            </div>
          </div>
        </div>
      ))}
      {data && <Pagination page={data.page} pages={data.pages} onChange={setPage} />}
    </div>
  );
}

function Dashboard() {
  const { user } = useAuth();
  const { stores, store } = useStore();
  const [tab, setTab] = useState<"overview" | "products" | "orders">("overview");
  const [adminStoreId, setAdminStoreId] = useState<number | null>(null);

  const storeId = user?.role === "store_owner" ? user.store_id : adminStoreId ?? store?.id ?? null;
  if (!storeId) return <p className="text-gray-500">No store selected.</p>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-bold">Dashboard</h1>
        {user?.role === "admin" && (
          <select className={`${input} max-w-xs`} value={storeId} onChange={(e) => setAdminStoreId(Number(e.target.value))}>
            {stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        )}
      </div>
      <div className="flex gap-2">
        {(["overview", "products", "orders"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={tab === t ? btnPrimary : btnGhost}>{t[0].toUpperCase() + t.slice(1)}</button>
        ))}
      </div>
      {tab === "overview" && <Overview storeId={storeId} />}
      {tab === "products" && <Products storeId={storeId} />}
      {tab === "orders" && <Orders storeId={storeId} />}
    </div>
  );
}

export default function AdminPage() {
  return <RequireAuth staffOnly><Dashboard /></RequireAuth>;
}
