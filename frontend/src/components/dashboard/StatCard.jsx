export default function StatCard({ label, value, icon: Icon }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5">
      <span className="rounded-xl bg-brand/20 p-3"><Icon size={22} /></span>
      <div>
        <p className="text-2xl font-extrabold">{value}</p>
        <p className="text-sm text-slate-600">{label}</p>
      </div>
    </div>
  )
}