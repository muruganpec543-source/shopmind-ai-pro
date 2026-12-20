"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";

export default function Login() {
  const { login, loginDemo } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    try { await login(email, password); router.push("/"); }
    catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }

  async function tryDemo() {
    setDemoBusy(true); setError("");
    try { await loginDemo(); router.push("/"); }
    catch (err) { setError((err as Error).message); }
    finally { setDemoBusy(false); }
  }

  const field = "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/10";
  const primary = "inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-60";
  const secondary = "inline-flex items-center justify-center rounded-xl border border-blue-200 bg-blue-50 px-5 py-3 text-sm font-semibold text-blue-700 transition hover:bg-blue-100 focus:outline-none focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:opacity-60";

  return (
    <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-blue-950/10 md:grid-cols-[0.9fr_1.1fr]">
      <div className="relative hidden overflow-hidden bg-blue-600 p-10 text-white md:flex md:flex-col">
        <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-white/10" />
        <div className="absolute -bottom-28 -left-24 h-80 w-80 rounded-full bg-blue-400/40" />
        <div className="relative">
          <Link href="/" className="inline-flex items-center gap-3 text-lg font-bold">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-sm text-blue-700">SM</span>
            ShopMind AI
          </Link>
          <p className="mt-16 text-sm font-semibold uppercase tracking-[0.2em] text-blue-100">Welcome back</p>
          <h2 className="mt-3 text-4xl font-bold leading-tight">Everything you need to shop smarter.</h2>
          <p className="mt-5 max-w-sm text-base leading-7 text-blue-100">Browse multiple stores, manage your cart, track orders, and ask AI agents for live answers.</p>
        </div>
        <div className="relative mt-auto space-y-3 pt-12 text-sm text-blue-50">
          <p>✓ Secure account sessions</p>
          <p>✓ Live product and stock data</p>
          <p>✓ One cart across multiple stores</p>
        </div>
      </div>

      <form onSubmit={submit} className="p-7 sm:p-12">
        <Link href="/" className="mb-10 inline-flex items-center gap-2 text-sm font-bold text-slate-900 md:hidden">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-blue-600 text-xs text-white">SM</span>
          ShopMind AI
        </Link>
        <p className="text-sm font-semibold text-blue-600">Account access</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Sign in to your account</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">Enter your registered email and password to continue.</p>

        {error && <p role="alert" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}

        <div className="mt-7 space-y-5">
          <div>
            <label htmlFor="login-email" className="mb-2 block text-sm font-semibold text-slate-700">Email address</label>
            <input id="login-email" className={field} type="email" placeholder="you@example.com" value={email}
              onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
          </div>
          <div>
            <label htmlFor="login-password" className="mb-2 block text-sm font-semibold text-slate-700">Password</label>
            <div className="relative">
              <input id="login-password" className={`${field} pr-20`} type={showPassword ? "text" : "password"} placeholder="Enter your password"
                value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
              <button type="button" onClick={() => setShowPassword((value) => !value)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-blue-600 hover:text-blue-800">
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>
        </div>

        <button className={`${primary} mt-6 w-full`} disabled={busy || demoBusy}>
          {busy ? "Signing in..." : "Sign in"}
        </button>

        <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-wider text-slate-400">
          <span className="h-px flex-1 bg-slate-200" /> or <span className="h-px flex-1 bg-slate-200" />
        </div>

        <button type="button" onClick={tryDemo} className={`${secondary} w-full`} disabled={busy || demoBusy}>
          {demoBusy ? "Opening demo..." : "Try demo — no account needed"}
        </button>

        <p className="mt-7 text-center text-sm text-slate-500">
          New to ShopMind AI? <Link href="/register" className="font-semibold text-blue-600 hover:text-blue-800">Create an account</Link>
        </p>
      </form>
    </div>
  );
}
