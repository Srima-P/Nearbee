import { Link } from 'react-router-dom'
import { MapPin, Star } from 'lucide-react'
import { mediaUrl } from '../../services/api'
import { categoryPhoto } from '../../utils/photos'
import Photo from '../common/Photo'

export default function BusinessCard({ b, action }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-sm transition hover:shadow-md">
      <Photo srcs={[mediaUrl(b.image), categoryPhoto(b.category)]} alt={b.name} className="h-48">
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
        {b.featured && (
          <span className="absolute left-3 top-3 rounded-full bg-brand px-3 py-0.5 text-xs font-bold">{b.badge || 'Featured'}</span>
        )}
        <span className="absolute bottom-3 left-3 rounded-full bg-white/90 px-3 py-0.5 text-xs font-semibold">{b.category}</span>
      </Photo>
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <h3 className="text-lg font-bold">{b.name}</h3>
        <p className="flex items-center gap-1 text-sm text-slate-600"><MapPin size={14} />{b.city}, {b.district}</p>
        <p className="flex items-center gap-3 text-sm">
          <span className="flex items-center gap-1"><Star size={14} className="fill-brand text-brand" />{b.rating ?? 'New'}</span>
          <span className={`font-semibold ${b.open_now ? 'text-success' : 'text-slate-500'}`}>{b.open_now ? 'Open now' : 'Closed'}</span>
          {b.distance_km != null && <span className="text-slate-500">{b.distance_km.toFixed(1)} km</span>}
        </p>
        {b.description && <p className="line-clamp-2 text-sm text-slate-600">{b.description}</p>}
        <Link to={`/business/${b.id}`} className="btn-dark mt-3">View details</Link>
        {action}
      </div>
    </article>
  )
}