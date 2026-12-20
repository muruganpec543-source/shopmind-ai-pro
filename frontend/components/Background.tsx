export default function Background() {
  return (
    <div aria-hidden className="professional-grid pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-slate-50">
      <div className="absolute -right-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-emerald-100/50 blur-3xl" />
      <div className="absolute -bottom-40 -left-40 h-[32rem] w-[32rem] rounded-full bg-sky-100/40 blur-3xl" />
    </div>
  );
}
