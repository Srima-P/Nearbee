import { Link } from 'react-router-dom'
import { Heart, Search } from 'lucide-react'
import api from '../../services/api'
import { useAuth } from '../../AuthContext'
import useLoad, { act } from '../../hooks/useLoad'
import Async from '../../components/common/Async'
import EmptyState from '../../components/common/EmptyState'

const Title = ({ children }) => <h1 className="text-2xl font-extrabold">{children}</h1>

function savedReviews(name) {
  return Object.keys(localStorage)
    .filter((k) => k.startsWith('myreview:') && k.endsWith(`:${name}`))
    .map((k) => ({ bid: k.split(':')[1], ...JSON.parse(localStorage.getItem(k)) }))
}

function FavList({ state, limit }) {
  const remove = (b) => act(api.delete(`/favourites/${b.id}`), 'Removed from favourites', state.reload)
  return (
    <Async state={state}>{(list) => list.length === 0
      ? <EmptyState title="No favourites yet" text="Tap Favourite on a business page to save it here."><Link to="/search" className="btn">Explore businesses</Link></EmptyState>
      : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {list.slice(0, limit || list.length).map((b) => (
            <li key={b.id} className="space-y-2 rounded-2xl border border-line bg-white p-5">
              <h3 className="text-lg font-bold">{b.name}</h3>
              <p className="text-sm text-slate-600">{b.address}</p>
              <div className="flex gap-4">
                <Link to={`/business/${b.id}`} className="btn-dark">View details</Link>
                <button className="font-semibold text-danger underline" onClick={() => remove(b)}>Remove</button>
              </div>
            </li>
          ))}
        </ul>
      )}</Async>
  )
}

export function CustomerOverview() {
  const { user } = useAuth()
  const favs = useLoad('/favourites')
  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-brand p-8">
        <h1 className="text-3xl font-extrabold">Welcome back, {user.name.split(' ')[0]}!</h1>
        <p className="mt-1">Discover trusted businesses near you.</p>
        <Link to="/search" className="btn-dark mt-4 gap-2"><Search size={18} /> Explore businesses</Link>
      </div>
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-xl font-bold"><Heart size={20} /> Your favourites</h2>
        <Link to="/customer/favourites" className="font-semibold underline">See all</Link>
      </div>
      <FavList state={favs} limit={4} />
      <p className="text-slate-600">Reviews written in this browser: {savedReviews(user.name).length}. <Link to="/customer/reviews" className="underline">View</Link></p>
    </div>
  )
}

export function Favourites() {
  const favs = useLoad('/favourites')
  return <div className="space-y-5"><Title>My favourites</Title><FavList state={favs} /></div>
}

export function MyReviews() {
  const { user } = useAuth()
  const list = savedReviews(user.name)
  return (
    <div className="space-y-5">
      <Title>My reviews</Title>
      <p className="max-w-2xl rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">
        Nearbee can only list reviews written in this browser. To edit, delete or report a review, open the business page.
      </p>
      {list.length === 0 ? <EmptyState title="No reviews found here" text="Reviews you write on a business page appear in this list." /> : (
        <ul className="space-y-3">
          {list.map((r) => (
            <li key={r.bid} className="space-y-1 rounded-2xl border border-line bg-white p-5">
              <p className="font-bold">{r.business || `Business #${r.bid}`}</p>
              <p><span className="text-brand">{'★'.repeat(r.rating)}</span><span className="text-line">{'★'.repeat(5 - r.rating)}</span></p>
              {r.body && <p>{r.body}</p>}
              <Link to={`/business/${r.bid}`} className="font-semibold underline">Open business page</Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function Profile() {
  const me = useLoad('/auth/me')
  return (
    <div className="max-w-xl space-y-5">
      <Title>My profile</Title>
      <Async state={me}>{(u) => (
        <dl className="space-y-3 rounded-2xl border border-line bg-white p-6">
          {[['Name', u.full_name], ['Email', u.email], ['Phone', u.phone], ['Account type', u.role]].map(([k, v]) => (
            <div key={k} className="flex gap-4"><dt className="w-32 font-semibold">{k}</dt><dd className="capitalize-first">{v}</dd></div>
          ))}
        </dl>
      )}</Async>
      <p className="text-sm text-slate-600">Editing profile details isn't available yet.</p>
    </div>
  )
}