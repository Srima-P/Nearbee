import { Link } from 'react-router-dom'

export default function Logo({ light = false }) {
  return (
    <Link to="/" className={`flex items-center gap-2 text-2xl font-extrabold tracking-tight ${light ? 'text-white' : 'text-charcoal'}`}>
      <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden="true">
        <path d="M16 2l12 7v14l-12 7L4 23V9z" fill="#FFC928" />
        <path d="M10 13h12M10 19h12" stroke="#202124" strokeWidth="3" strokeLinecap="round" />
      </svg>
      Nearbee
    </Link>
  )
}