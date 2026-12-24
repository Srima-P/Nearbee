import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import api, { errorText } from '../../services/api'
import BusinessCard from '../../components/business/BusinessCard'
import EmptyState from '../../components/common/EmptyState'
import Photo from '../../components/common/Photo'
import { IMG, categoryPhoto, districtPhoto } from '../../utils/photos'

const ICONS = {
  Restaurants: '🍽️', Hospitals: '🏥', Healthcare: '🏥', Education: '🎓', Shopping: '🛍️', Groceries: '🛒',
  Automobile: '🚗', 'Beauty & Salon': '💇', Beauty: '💇', 'Home Services': '🔧', Hotels: '🏨', Textiles: '🧵', Others: '📍',
}
const POPULAR = ['Chennai', 'Coimbatore', 'Madurai', 'Salem', 'Namakkal', 'Erode', 'Tiruppur', 'Tiruchirappalli']
const shade = 'absolute inset-0 bg-gradient-to-t from-black/70 to-transparent'
const tile = 'group relative block overflow-hidden rounded-2xl text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-brand'

export default function Landing() {
  const navigate = useNavigate()
  const { hash } = useLocation()
  const [meta, setMeta] = useState({ districts: [], categories: [] })
  const [featured, setFeatured] = useState(null)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ q: '', district: '' })

  useEffect(() => {
    api.get('/meta').then((r) => setMeta(r.data)).catch((e) => setError(errorText(e)))
    api.get('/businesses')
      .then((r) => setFeatured(r.data.filter((b) => b.featured).slice(0, 3)))
      .catch((e) => { setError(errorText(e)); setFeatured([]) })
  }, [])

  useEffect(() => {
    if (hash) document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' })
  }, [hash])

  const go = (params) => {
    const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v))
    navigate(`/search?${new URLSearchParams(clean)}`)
  }
  const popular = POPULAR.map((n) => meta.districts.find((d) => d.name === n)).filter(Boolean)

  return (
    <>
      <Photo srcs={[IMG.hero]} className="px-5 py-20 text-center text-white sm:py-28">
        <div className="absolute inset-0 bg-charcoal/70" />
        <div className="relative mx-auto max-w-3xl">
          <h1 className="text-4xl font-extrabold leading-tight sm:text-5xl">
            Discover local businesses <span className="text-brand">near you</span>
          </h1>
          <p className="mt-4 text-lg text-slate-200">Find nearby. Choose better.</p>
          <form
            onSubmit={(e) => { e.preventDefault(); go(form) }}
            className="mx-auto mt-8 grid gap-3 rounded-2xl bg-white p-4 text-left shadow-xl sm:grid-cols-[1fr_200px_auto]"
          >
            <input aria-label="Search" placeholder="Search business, service or keyword" className="input"
              value={form.q} onChange={(e) => setForm({ ...form, q: e.target.value })} />
            <select aria-label="District" className="input" value={form.district}
              onChange={(e) => setForm({ ...form, district: e.target.value })}>
              <option value="">All districts</option>
              {meta.districts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            <button className="btn">Find businesses</button>
          </form>
          {error && <p role="alert" className="mt-4 rounded bg-red-100 px-3 py-2 text-danger">{error}</p>}
        </div>
      </Photo>

      <section id="categories" className="mx-auto max-w-6xl px-5 py-14">
        <h2 className="mb-6 text-2xl font-extrabold">Explore categories</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {meta.categories.map((c) => (
            <button key={c.id} onClick={() => go({ category: c.id })} className={tile}>
              <Photo srcs={[categoryPhoto(c.name)]} className="h-36 transition duration-300 group-hover:scale-105" />
              <div className={shade} />
              <span className="absolute bottom-3 left-4 flex items-center gap-2 font-bold text-white">
                <span className="text-xl">{ICONS[c.name] || '📍'}</span>{c.name}
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="bg-white px-5 py-14">
        <div className="mx-auto max-w-6xl">
          <h2 className="mb-6 text-2xl font-extrabold">Explore districts</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {popular.map((d) => (
              <Link key={d.id} to={`/search?district=${d.id}`} className={tile}>
                <Photo srcs={[districtPhoto(d.name)]} className="h-32 transition duration-300 group-hover:scale-105" />
                <div className={shade} />
                <span className="absolute bottom-3 left-4 font-bold text-white">{d.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-14">
        <h2 className="mb-6 text-2xl font-extrabold">Featured businesses</h2>
        {featured === null ? (
          <div className="grid gap-5 sm:grid-cols-3">
            {[1, 2, 3].map((i) => <div key={i} className="h-96 animate-pulse rounded-2xl bg-line" />)}
          </div>
        ) : featured.length === 0 ? (
          <EmptyState title="No featured businesses yet" text="Check back soon." />
        ) : (
          <div className="grid gap-5 sm:grid-cols-3">{featured.map((b) => <BusinessCard key={b.id} b={b} />)}</div>
        )}
      </section>

      <section className="px-5 pb-16">
        <Photo srcs={[IMG.owner]} className="mx-auto max-w-6xl rounded-2xl px-6 py-16 text-center text-white">
          <div className="absolute inset-0 bg-charcoal/70" />
          <div className="relative">
            <h2 className="text-3xl font-extrabold">Are you a business owner?</h2>
            <p className="mt-2 text-slate-200">Bring your business to Nearbee. Listing is free.</p>
            <Link to="/register?role=owner" className="btn mt-6">Register now</Link>
          </div>
        </Photo>
      </section>
    </>
  )
}