"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";

export default function Register() {
  const { register } = useAuth();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true); setError("");
    try { await register(name, email, password); router.push("/"); }
    catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }

  const field = "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/10";
  const primary = "inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-60";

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
          <p className="mt-16 text-sm font-semibold uppercase tracking-[0.2em] text-blue-100">Start shopping</p>
          <h2 className="mt-3 text-4xl font-bold leading-tight">Create your ShopMind account.</h2>
          <p className="mt-5 max-w-sm text-base leading-7 text-blue-100">Save your cart, place orders across stores, and get answers from live AI agents.</p>
        </div>
        <div className="relative mt-auto space-y-3 pt-12 text-sm text-blue-50">
          <p>✓ Free customer account</p>
          <p>✓ Secure password authentication</p>
          <p>✓ Your cart and orders stay private</p>
        </div>
      </div>

      <form onSubmit={submit} className="p-7 sm:p-12">
        <Link href="/" className="mb-10 inline-flex items-center gap-2 text-sm font-bold text-slate-900 md:hidden">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-blue-600 text-xs text-white">SM</span>
          ShopMind AI
        </Link>
        <p className="text-sm font-semibold text-blue-600">New account</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Create your account</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">Use your email and a secure password to get started.</p>

        {error && <p role="alert" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}

        <div className="mt-7 space-y-4">
          <div>
            <label htmlFor="register-name" className="mb-2 block text-sm font-semibold text-slate-700">Full name</label>
            <input id="register-name" className={field} placeholder="Your full name" value={name}
              onChange={(e) => setName(e.target.value)} autoComplete="name" required minLength={2} maxLength={120} />
          </div>
          <div>
            <label htmlFor="register-email" className="mb-2 block text-sm font-semibold text-slate-700">Email address</label>
            <input id="register-email" className={field} type="email" placeholder="you@example.com" value={email}
              onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
          </div>
          <div>
            <label htmlFor="register-password" className="mb-2 block text-sm font-semibold text-slate-700">Password</label>
            <div className="relative">
              <input id="register-password" className={`${field} pr-20`} type={showPassword ? "text" : "password"} placeholder="At least 8 characters"
                value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required minLength={8} maxLength={72} />
              <button type="button" onClick={() => setShowPassword((value) => !value)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-blue-600 hover:text-blue-800">
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>
          <div>
            <label htmlFor="register-confirm" className="mb-2 block text-sm font-semibold text-slate-700">Confirm password</label>
            <input id="register-confirm" className={field} type={showPassword ? "text" : "password"} placeholder="Re-enter your password"
              value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password" required minLength={8} maxLength={72} />
          </div>
        </div>

        <button className={`${primary} mt-6 w-full`} disabled={busy}>{busy ? "Creating account..." : "Create account"}</button>
        <p className="mt-7 text-center text-sm text-slate-500">
          Already have an account? <Link href="/login" className="font-semibold text-blue-600 hover:text-blue-800">Sign in</Link>
        </p>
      </form>
    </div>
  );
}
