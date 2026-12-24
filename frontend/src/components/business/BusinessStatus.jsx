const STYLES = {
  verified: 'bg-green-100 text-success',
  pending: 'bg-amber-100 text-amber-800',
  rejected: 'bg-red-100 text-danger',
}

export default function BusinessStatus({ status }) {
  return (
    <span className={`rounded-full px-3 py-0.5 text-xs font-bold uppercase ${STYLES[status] || 'bg-line'}`}>{status}</span>
  )
}