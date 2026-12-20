export const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);

export const btn =
  "inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50";
export const btnPrimary = `${btn} bg-slate-900 text-white shadow-sm hover:bg-slate-800 hover:shadow-md`;
export const btnGhost = `${btn} border border-slate-200 bg-white text-slate-700 shadow-sm hover:border-slate-300 hover:bg-slate-50`;
export const btnDanger = `${btn} border border-rose-200 bg-white text-rose-600 shadow-sm hover:bg-rose-50`;
export const input =
  "w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20";
export const card =
  "rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-200 hover:border-slate-300 hover:shadow-md";

export const STATUS_STYLE: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  confirmed: "bg-sky-100 text-sky-800",
  shipped: "bg-purple-100 text-purple-800",
  delivered: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-gray-200 text-gray-600",
};

export const CHIP_COLORS = [
  "bg-slate-100 text-slate-700 hover:bg-slate-200", "bg-slate-100 text-slate-700 hover:bg-slate-200",
  "bg-slate-100 text-slate-700 hover:bg-slate-200", "bg-slate-100 text-slate-700 hover:bg-slate-200",
  "bg-slate-100 text-slate-700 hover:bg-slate-200",
];
