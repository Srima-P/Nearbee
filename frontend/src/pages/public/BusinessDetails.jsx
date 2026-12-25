import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Globe, Heart, Mail, MapPin, Navigation, Phone } from 'lucide-react'
import toast from 'react-hot-toast'
import api, { errorText, mediaUrl } from '../../services/api'
import { useAuth } from '../../AuthContext'
import EmptyState from '../../components/common/EmptyState'
import Photo from '../../components/common/Photo'
import { categoryPhoto } from '../../utils/photos'
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const clock = (t) => { const [h, m] = t.split(':'); return `${+h % 12 || 12}:${m} ${+h < 12 ? 'AM' : 'PM'}` }
const Stars = ({ n }) => (
  <span aria-label={`${n} out of 5`} className="text-brand">{'★'.repeat(n)}<span className="text-line">{'★'.repeat(5 - n)}</span></span>
)

export default function BusinessDetails() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const key = `myreview:${id}:${user?.name}`
  const [b, setB] = useState(null)
  const [error, setError] = useState('')
  const [fav, setFav] = useState(false)
  const [active, setActive] = useState(0)
  const [mine, setMine] = useState(() => JSON.parse(localStorage.getItem(key) || 'null'))
  const [form, setForm] = useState({ rating: mine?.rating || 5, body: mine?.body || '' })

  const load = () =>
    api.get(`/businesses/${id}`).then((r) => setB(r.data)).catch((e) => setError(errorText(e)))

  useEffect(() => { load() }, [id])
  useEffect(() => {
    if (user) api.get('/favourites').then((r) => setFav(r.data.some((x) => x.id === Number(id)))).catch(() => {})
  }, [id, user])

  const interact = () => api.post(`/businesses/${id}/interaction`).catch(() => {})
  const needLogin = () => { toast('Please log in first'); navigate('/login'); }

  const toggleFav = async () => {
    if (!user) return needLogin()
    try {
      await (fav ? api.delete(`/favourites/${id}`) : api.post(`/favourites/${id}`))
      setFav(!fav)
      toast.success(fav ? 'Removed from favourites' : 'Saved to favourites')
    } catch (e) { toast.error(errorText(e)) }
  }

  const submit = async (e) => {
    e.preventDefault()
    try {
      let rid = mine?.id
      if (rid) await api.put(`/reviews/${rid}`, form)
      else rid = (await api.post(`/businesses/${id}/reviews`, form)).data.id
      const saved = { id: rid, ...form, business: b.name }
      localStorage.setItem(key, JSON.stringify(saved))
      setMine(saved)
      toast.success('Review saved')
      load()
    } catch (err) { toast.error(errorText(err)) }
  }

  const remove = async () => {
    if (!window.confirm('Delete your review?')) return
    try {
      await api.delete(`/reviews/${mine.id}`)
      localStorage.removeItem(key)
      setMine(null)
      setForm({ rating: 5, body: '' })
      toast.success('Review deleted')
      load()
    } catch (err) { toast.error(errorText(err)) }
  }

  const report = async (rid) => {
    const reason = window.prompt('Why are you reporting this review?')
    if (!reason || reason.trim().length < 3) return
    try { toast.success((await api.post(`/reviews/${rid}/report`, { reason: reason.trim() })).data.message) }
    catch (err) { toast.error(errorText(err)) }
  }

  if (error) return <div className="mx-auto max-w-3xl px-5 py-16"><EmptyState title="Business not found" text={error}><Link to="/search" className="btn">Back to search</Link></EmptyState></div>
  if (!b) return <div className="mx-auto max-w-4xl px-5 py-10"><div className="h-80 animate-pulse rounded-2xl bg-line" /></div>

  const hasMap = b.latitude != null && b.longitude != null
  const dest = hasMap ? `${b.latitude},${b.longitude}` : encodeURIComponent(`${b.address}, ${b.city}`)
  const cover = mediaUrl(b.images[active]?.url)
  const hours = Object.fromEntries(b.hours.map((h) => [h.day, h]))
  const section = 'rounded-2xl border border-line bg-white p-6'

  return (
    <div className="mx-auto max-w-4xl space-y-5 px-5 py-8">
      <div className="overflow-hidden rounded-2xl bg-white">
       <Photo srcs={[cover, categoryPhoto(b.category)]} alt={b.name} className="h-64 sm:h-80" />
        {b.images.length > 1 && (
          <div className="flex gap-2 overflow-x-auto p-3">
            {b.images.map((im, i) => (
              <button key={im.id} onClick={() => setActive(i)} aria-label={`Photo ${i + 1}`}
                className={`h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 ${i === active ? 'border-brand' : 'border-transparent'}`}>
                <img src={mediaUrl(im.url)} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className={section}>
        <h1 className="text-3xl font-extrabold">{b.name}</h1>
        <p className="mt-1 text-slate-600">{b.category} · {b.city}, {b.district}</p>
        <p className="mt-2 flex flex-wrap items-center gap-3">
          {b.rating ? <><Stars n={Math.round(b.rating)} /> <b>{b.rating}</b> ({b.reviews.length} reviews)</> : 'No reviews yet'}
          <span className={`font-semibold ${b.open_now ? 'text-success' : 'text-slate-500'}`}>{b.open_now ? 'Open now' : 'Closed now'}</span>
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          {b.phone && <a href={`tel:${b.phone}`} onClick={interact} className="btn gap-2"><Phone size={18} /> Call now</a>}
          <a href={`https://www.google.com/maps/dir/?api=1&destination=${dest}`} target="_blank" rel="noreferrer" onClick={interact} className="btn-dark gap-2"><Navigation size={18} /> Directions</a>
          <button onClick={toggleFav} className="btn-dark gap-2" aria-pressed={fav}>
            <Heart size={18} className={fav ? 'fill-brand text-brand' : ''} /> {fav ? 'Saved' : 'Favourite'}
          </button>
        </div>
      </div>

      {b.description && <div className={section}><h2 className="mb-2 text-xl font-bold">About the business</h2><p className="whitespace-pre-line text-slate-700">{b.description}</p></div>}

      {b.services.length > 0 && (
        <div className={section}>
          <h2 className="mb-3 text-xl font-bold">Services</h2>
          <div className="flex flex-wrap gap-2">{b.services.map((s) => <span key={s} className="rounded-full bg-brand/20 px-4 py-1 font-medium">{s}</span>)}</div>
        </div>
      )}

      <div className={section}>
        <h2 className="mb-3 text-xl font-bold">Business hours</h2>
        <dl className="grid gap-1 sm:max-w-sm">
          {DAYS.map((d, i) => (
            <div key={d} className="flex justify-between"><dt className="font-medium">{d}</dt>
              <dd>{hours[i] ? `${clock(hours[i].opens)} - ${clock(hours[i].closes)}` : 'Closed'}</dd></div>
          ))}
        </dl>
      </div>

      <div className={`${section} space-y-2`}>
        <h2 className="mb-1 text-xl font-bold">Contact information</h2>
        {b.phone && <p className="flex items-center gap-2"><Phone size={16} /> {b.phone}</p>}
        {b.email && <p className="flex items-center gap-2"><Mail size={16} /> {b.email}</p>}
        {b.website && <p className="flex items-center gap-2"><Globe size={16} /> <a className="underline" href={b.website} target="_blank" rel="noreferrer">{b.website}</a></p>}
        <p className="flex items-center gap-2"><MapPin size={16} /> {b.address}{b.pincode ? `, ${b.pincode}` : ''}</p>
        {hasMap && (
          <iframe title="Map" loading="lazy" className="mt-3 h-64 w-full rounded-xl border border-line"
            src={`https://www.openstreetmap.org/export/embed.html?bbox=${b.longitude - 0.01},${b.latitude - 0.01},${+b.longitude + 0.01},${+b.latitude + 0.01}&layer=mapnik&marker=${b.latitude},${b.longitude}`} />
        )}
      </div>

      <div className={section}>
        <h2 className="mb-4 text-xl font-bold">Customer reviews</h2>
        {b.reviews.length === 0 && <p className="mb-4 text-slate-600">No reviews yet. Be the first to review.</p>}
        <ul className="space-y-4">
          {b.reviews.map((r) => (
            <li key={r.id} className="border-b border-line pb-4 last:border-0">
              <p className="flex items-center gap-2"><Stars n={r.rating} /> <b>{r.author}</b>
                <span className="text-sm text-slate-500">{new Date(r.created_at).toLocaleDateString('en-IN')}</span></p>
              {r.body && <p className="mt-1">{r.body}</p>}
              {r.reply && <p className="mt-2 rounded-lg bg-canvas p-3 text-sm"><b>Owner reply:</b> {r.reply}</p>}
              {user && r.id !== mine?.id && <button onClick={() => report(r.id)} className="mt-1 text-sm text-slate-500 underline">Report</button>}
            </li>
          ))}
        </ul>

        {user ? (
          <form onSubmit={submit} className="mt-6 space-y-3 rounded-xl bg-canvas p-4">
            <h3 className="font-bold">{mine ? 'Edit your review' : 'Write a review'}</h3>
            <div role="radiogroup" aria-label="Rating" className="flex gap-1 text-3xl">
              {[1, 2, 3, 4, 5].map((n) => (
                <button type="button" key={n} aria-label={`${n} stars`} onClick={() => setForm({ ...form, rating: n })}
                  className={n <= form.rating ? 'text-brand' : 'text-line'}>★</button>
              ))}
            </div>
            <textarea className="input" rows={3} maxLength={1500} placeholder="Share your experience"
              value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
            <div className="flex gap-3">
              <button className="btn-dark">{mine ? 'Update review' : 'Submit review'}</button>
              {mine && <button type="button" onClick={remove} className="font-semibold text-danger underline">Delete</button>}
            </div>
            {!mine && <p className="text-xs text-slate-500">If you already reviewed this business on another device, you can't edit it here.</p>}
          </form>
        ) : (
          <p className="mt-6"><Link to="/login" className="btn">Log in to write a review</Link></p>
        )}
      </div>
    </div>
  )
}