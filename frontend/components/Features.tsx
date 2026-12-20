const ITEMS = [
  { icon: "01", title: "Fast delivery", text: "Quick shipping from every store" },
  { icon: "02", title: "Secure accounts", text: "Protected sessions and private orders" },
  { icon: "03", title: "AI assistants", text: "Five agents that check live stock" },
  { icon: "04", title: "Easy returns", text: "Clear store policies, no surprises" },
];

export default function Features() {
  return (
    <div className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-4">
      {ITEMS.map((f) => (
        <div key={f.title} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-50 text-xs font-bold text-emerald-700">{f.icon}</div>
          <p className="mt-3 font-semibold text-slate-900">{f.title}</p>
          <p className="mt-1 text-sm leading-5 text-slate-500">{f.text}</p>
        </div>
      ))}
    </div>
  );
}
