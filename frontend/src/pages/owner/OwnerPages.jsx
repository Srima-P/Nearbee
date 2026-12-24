import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, MousePointerClick, Plus, Star, Store } from 'lucide-react'
import api, { errorText } from '../../services/api'
import { useAuth } from '../../AuthContext'
import Photo from '../../components/common/Photo'
import EmptyState from '../../components/common/EmptyState'
import StatCard from '../../components/dashboard/StatCard'
import BusinessStatus from '../../components/business/BusinessStatus'
import { IMG } from '../../utils/photos'

function useMyBusinesses() {
  const [list, setList] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    api.get('/owner/businesses')
      .then((r) => setList(r.data))
      .catch((e) => { setError(errorText(e)); setList([]) })
  }, [])
  return { list, error }
}

const AddButton = () => (
  <Link to="/owner/businesses/new" className="btn gap-2"><Plus size={18} /> Add business</Link>
)

function BusinessList({ list }) {
  if (list === null) return <div className="h-24 animate-pulse rounded-2xl bg-line" />
  if (list.length === 0) {
    return (
      <EmptyState title="No businesses yet" text="Add your first business to appear in search.">
        <AddButton />
      </EmptyState>
    )
  }
  return (
    <ul className="space-y-3">
      {list.map((b) => (
        <li key={b.id} className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-lg font-bold">{b.name}</h3>
            <p className="mt-1 text-sm text-slate-600">
              Views {b.view_count} · Interactions {b.interaction_count} · Reviews {b.review_count}
              {b.rating ? ` · ★ ${b.rating}` : ''}
            </p>
            {b.status === 'pending' && (
              <p className="mt-1 text-sm text-amber-800">Visible to customers after an administrator approves it.</p>
            )}
          </div>
          <div className="flex items-center gap-3">
            <BusinessStatus status={b.status} />
            <Link to={`/owner/businesses/${b.id}`} className="btn">Manage</Link>
            {b.status === 'verified' && <Link to={`/business/${b.id}`} className="btn-dark">View listing</Link>}
          </div>
        </li>
      ))}
    </ul>
  )
}

export function OwnerOverview() {
  const { user } = useAuth()
  const { list, error } = useMyBusinesses()
  const sum = (k) => (list || []).reduce((n, b) => n + Number(b[k] || 0), 0)
  const rated = (list || []).filter((b) => b.rating)
  const avg = rated.length ? (rated.reduce((n, b) => n + b.rating, 0) / rated.length).toFixed(1) : '–'
  const ready = list !== null

  return (
    <div className="space-y-6">
      <Photo srcs={[IMG.owner]} className="rounded-2xl">
        <div className="absolute inset-0 bg-charcoal/70" />
        <div className="relative p-8 text-white">
          <h1 className="text-3xl font-extrabold">Welcome back, {user.name.split(' ')[0]}!</h1>
          <p className="mt-1 text-slate-200">Manage your listings and see how customers find you.</p>
        </div>
      </Photo>
      {error && <p role="alert" className="rounded bg-red-100 px-3 py-2 text-danger">{error}</p>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Businesses" value={ready ? list.length : '–'} icon={Store} />
        <StatCard label="Profile views" value={ready ? sum('view_count') : '–'} icon={Eye} />
        <StatCard label="Interactions (calls, directions)" value={ready ? sum('interaction_count') : '–'} icon={MousePointerClick} />
        <StatCard label={`Reviews · avg rating ${avg}`} value={ready ? sum('review_count') : '–'} icon={Star} />
      </div>
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">My businesses</h2>
        <AddButton />
      </div>
      <BusinessList list={list} />
    </div>
  )
}

export function MyBusinesses() {
  const { list, error } = useMyBusinesses()
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold">My businesses</h1>
        <AddButton />
      </div>
      {error && <p role="alert" className="rounded bg-red-100 px-3 py-2 text-danger">{error}</p>}
      <BusinessList list={list} />
    </div>
  )
}