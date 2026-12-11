export default function FootfallChart({ data }: { data: { date: string; count: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.count));
  return (
    <div className="card p-4">
      <h2 className="mb-3 font-display font-bold">7-day footfall</h2>
      <div className="flex h-40 items-end gap-3">
        {data.map((d, i) => (
          <div key={d.date} className="flex flex-1 flex-col items-center justify-end gap-1">
            <span className="num text-xs text-zinc-400">{d.count}</span>
            <div className={`w-full rounded-t ${i === data.length - 1 ? "bg-lime" : "bg-[#3a4150]"}`} style={{ height: `${(d.count / max) * 100}%`, minHeight: 2 }} />
            <span className="num text-xs text-zinc-500">{new Date(d.date + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short" })}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
