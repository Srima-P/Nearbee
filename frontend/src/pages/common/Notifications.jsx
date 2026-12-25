import { useEffect, useState } from 'react'
import { Bell } from 'lucide-react'
import api, { errorText } from '../../services/api'
import EmptyState from '../../components/common/EmptyState'

export default function Notifications() {
  const [list, setList] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    api.get('/notifications').then((r) => setList(r.data)).catch((e) => { setError(errorText(e)); setList([]) })
  }, [])
  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-2xl font-extrabold">Notifications</h1>
      {error && <p role="alert" className="rounded bg-red-100 px-3 py-2 text-danger">{error}</p>}
      {list === null ? <div className="h-20 animate-pulse rounded-2xl bg-line" />
        : list.length === 0 ? <EmptyState title="No notifications yet" />
        : (
          <ul className="space-y-2">
            {list.map((n) => (
              <li key={n.id} className="flex items-start gap-3 rounded-2xl border border-line bg-white p-4">
                <Bell size={18} className="mt-0.5 shrink-0" />
                <div>
                  <p className={n.is_read ? '' : 'font-bold'}>{n.message}</p>
                  <p className="text-xs text-slate-500">{new Date(n.created_at).toLocaleString('en-IN')}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
    </div>
  )
}