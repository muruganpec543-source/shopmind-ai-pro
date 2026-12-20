import Link from "next/link";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-800 bg-slate-950 text-white">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 text-sm md:grid-cols-3">
        <div>
          <p className="flex items-center gap-2 text-lg font-bold"><span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-500 text-xs text-slate-950">SM</span> ShopMind AI</p>
          <p className="mt-3 max-w-sm text-slate-400">Multi-store shopping with AI agents that work from live data.</p>
        </div>
        <div className="space-y-1">
          <p className="font-semibold">Shop</p>
          <Link href="/" className="block text-slate-400 hover:text-white">Catalog</Link>
          <Link href="/cart" className="block text-slate-400 hover:text-white">Cart</Link>
          <Link href="/orders" className="block text-slate-400 hover:text-white">My orders</Link>
        </div>
        <div className="space-y-1">
          <p className="font-semibold">Help</p>
          <Link href="/chat" className="block text-slate-400 hover:text-white">AI assistant</Link>
          <span className="block text-slate-500">No real payments are processed.</span>
        </div>
      </div>
      <p className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">© {new Date().getFullYear()} ShopMind AI</p>
    </footer>
  );
}
