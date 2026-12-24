export default function EmptyState({ title, text, children }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-white p-10 text-center">
      <p className="text-lg font-bold">{title}</p>
      {text && <p className="mt-1 text-slate-600">{text}</p>}
      {children && <div className="mt-4">{children}</div>}
    </div>
  )
}