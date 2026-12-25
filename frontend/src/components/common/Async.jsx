export default function Async({ state, children }) {
  if (state.error) return <p role="alert" className="rounded bg-red-100 px-3 py-2 text-danger">{state.error}</p>
  if (state.data === null) return <div className="h-32 animate-pulse rounded-2xl bg-line" />
  return children(state.data)
}