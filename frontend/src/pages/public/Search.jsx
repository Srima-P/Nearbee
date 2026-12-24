import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import api, { errorText } from '../../services/api'
import BusinessCard from '../../components/business/BusinessCard'
import EmptyState from '../../components/common/EmptyState'

const LIMIT = 12

export default function Search() {
  const [params, setParams] = useSearchParams()
  const [meta, setMeta] = useState({ districts: [], cities: [], categories: [] })
  const [list, setList] = useState(null)
  const [error, setError] = useState('')
  const [f, setF] = useState(Object.fromEntries(params))
  const offset = Number(params.get('offset') || 0)

  useEffect(() => {
    api.get('/meta').then((r) => setMeta(r.data)).catch((e) => setError(errorText(e)))
  }, [])

  useEffect(() => {
    setList(null)
    setError('')
    setF(Object.fromEntries(params))
    api.get('/businesses', { params: { ...Object.fromEntries(params), limit: LIMIT } })
      .then((r) => setList(r.data))
      .catch((e) => { setError(errorText(e)); setList([]) })
  }, [params])

  const apply = (next) =>
    setParams(Object.fromEntries(Object.entries(next).filter(([k, v]) => v !== '' && v != null && k !== 'offset')))
  const page = (o) => {
    const n = Object.fromEntries(params)
    if (o > 0) n.offset = o
    else delete n.offset
    setParams(n)
  }
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value, ...(k === 'district' && { city: '' }) })
  const changeSort = (value) => {
    if (value !== 'distance') return apply({ ...f, sort: value, lat: '', lng: '' })
    navigator.geolocation?.getCurrentPosition(
      (p) => apply({ ...f, sort: value, lat: p.coords.latitude, lng: p.coords.longitude }),
      () => toast.error('Allow location access to sort by distance'),
    )
  }

  const cities = meta.cities.filter((c) => !f.district || String(c.district_id) === f.district)
  const Select = ({ k, label, items }) => (
    <label className="block text-sm font-semibold">{label}
      <select className="input mt-1" value={f[k] || ''} onChange={set(k)}>
        <option value="">All</option>
        {items.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
      </select>
    </label>
  )

  return (
    <div className="mx-auto max-w-6xl px-5 py-8">
      <form onSubmit={(e) => { e.preventDefault(); apply(f) }} className="mb-6 flex flex-col gap-3 sm:flex-row">
        <input aria-label="Search" className="input" placeholder="Search business, service or keyword"
          value={f.q || ''} onChange={set('q')} />
        <button className="btn">Search</button>
      </form>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <form onSubmit={(e) => { e.preventDefault(); apply(f) }} className="space-y-4 self-start rounded-2xl border border-line bg-white p-5">
          <h2 className="text-lg font-bold">Filters</h2>
          <Select k="category" label="Category" items={meta.categories} />
          <Select k="district" label="District" items={meta.districts} />
          <Select k="city" label="City" items={cities} />
          <label className="block text-sm font-semibold">Minimum rating
            <select className="input mt-1" value={f.min_rating || ''} onChange={set('min_rating')}>
              <option value="">Any</option>
              {[3, 4, 4.5].map((r) => <option key={r} value={r}>{r}+ stars</option>)}
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={f.open_now === 'true'}
              onChange={(e) => setF({ ...f, open_now: e.target.checked ? 'true' : '' })} />
            Open now
          </label>
          <label className="block text-sm font-semibold">Service
            <input className="input mt-1" placeholder="e.g. delivery" value={f.service || ''} onChange={set('service')} />
          </label>
          <button className="btn-dark w-full">Apply filters</button>
          <button type="button" className="w-full text-sm underline" onClick={() => setParams({})}>Clear all</button>
        </form>

        <section>
          <div className="mb-4 flex items-center justify-between">
            <p className="text-slate-600">{list ? `Showing ${list.length} result${list.length === 1 ? '' : 's'}` : 'Searching…'}</p>
            <label className="flex items-center gap-2 text-sm font-semibold">Sort
              <select className="input w-auto" value={f.sort || 'relevance'} onChange={(e) => changeSort(e.target.value)}>
                <option value="relevance">Relevance</option>
                <option value="rating">Highest rated</option>
                <option value="distance">Nearest first</option>
              </select>
            </label>
          </div>
          {error && <p role="alert" className="mb-4 rounded bg-red-100 px-3 py-2 text-danger">{error}</p>}
          {list === null ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3].map((i) => <div key={i} className="h-80 animate-pulse rounded-2xl bg-line" />)}
            </div>
          ) : list.length === 0 && !error ? (
            <EmptyState title="No businesses found" text="Try a different keyword, or clear some filters." />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{list.map((b) => <BusinessCard key={b.id} b={b} />)}</div>
          )}
          <div className="mt-8 flex justify-center gap-3">
            <button className="btn-dark" disabled={offset === 0} onClick={() => page(Math.max(0, offset - LIMIT))}>Previous</button>
            <button className="btn-dark" disabled={!list || list.length < LIMIT} onClick={() => page(offset + LIMIT)}>Next</button>
          </div>
        </section>
      </div>
    </div>
  )
}