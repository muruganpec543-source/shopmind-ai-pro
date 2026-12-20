"use client";
import Link from "next/link";
import { useAuth } from "./AuthProvider";
import { useCart } from "./CartProvider";
import { useStore } from "./StoreProvider";

export default function Navbar() {
  const { user, logout } = useAuth();
  const { cart } = useCart();
  const { stores, store, setStoreId } = useStore();
  const staff = user?.role === "admin" || user?.role === "store_owner";
  const link = "rounded-lg px-3 py-2 text-slate-600 transition hover:bg-slate-100 hover:text-slate-950";

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 text-slate-900 shadow-sm backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 text-sm">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold tracking-tight">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-slate-900 text-sm text-white">SM</span>
          <span>ShopMind <span className="text-emerald-600">AI</span></span>
        </Link>
        {stores.length > 0 && (
          <select
            value={store?.id ?? ""} onChange={(e) => setStoreId(Number(e.target.value))}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-slate-700 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20" aria-label="Store"
          >
            {stores.map((s) => <option key={s.id} value={s.id} className="text-gray-900">{s.name}</option>)}
          </select>
        )}
        <Link href="/chat" className={link}>✨ AI Assistant</Link>
        {user && <Link href="/orders" className={link}>Orders</Link>}
        {staff && <Link href="/admin" className={link}>Dashboard</Link>}
        <div className="ml-auto flex items-center gap-3">
          <Link href="/cart" className="relative rounded-lg border border-slate-200 px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50">
            Cart
            {cart.item_count > 0 && (
              <span className="ml-1 rounded-full bg-emerald-100 px-1.5 text-xs font-bold text-emerald-800">{cart.item_count}</span>
            )}
          </Link>
          {user ? (
            <>
              <span className="hidden sm:inline">Hi, {user.name.split(" ")[0]}</span>
              <button onClick={logout} className="rounded-lg border border-slate-200 px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50">Logout</button>
            </>
          ) : (
            <>
              <Link href="/login" className={link}>Login</Link>
              <Link href="/register" className="rounded-lg bg-slate-900 px-3 py-2 font-semibold text-white hover:bg-slate-800">Sign up</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
