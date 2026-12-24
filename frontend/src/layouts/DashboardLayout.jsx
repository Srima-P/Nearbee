import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Award, Bell, Heart, LayoutDashboard, LogOut, Menu, Plus, Search, ShieldCheck, Star, Store, Tags, User, Users, X } from 'lucide-react'
import Logo from '../components/common/Logo'
import { useAuth } from '../AuthContext'

const NAV = {
  customer: [
    ['Overview', '/customer/dashboard', LayoutDashboard], ['Explore businesses', '/search', Search],
    ['Favourites', '/customer/favourites', Heart], ['My reviews', '/customer/reviews', Star],
    ['Notifications', '/customer/notifications', Bell], ['Profile', '/customer/profile', User],
  ],
  owner: [
    ['Overview', '/owner/dashboard', LayoutDashboard], ['My businesses', '/owner/businesses', Store],
    ['Add business', '/owner/businesses/new', Plus], ['Reviews', '/owner/reviews', Star],
    ['Notifications', '/owner/notifications', Bell],
  ],
  admin: [
    ['Overview', '/admin/dashboard', LayoutDashboard], ['Users', '/admin/users', Users],
    ['Businesses', '/admin/businesses', Store], ['Verification', '/admin/verifications', ShieldCheck],
    ['Categories', '/admin/categories', Tags], ['Reviews', '/admin/reviews', Star],
    ['Featured', '/admin/featured', Award],
  ],
}

export default function DashboardLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  const items = NAV[user.role].map(([label, to, Icon]) => (
    <NavLink
      key={to} to={to} end={to.endsWith('dashboard') || to === '/search'} onClick={() => setOpen(false)}
      className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2 font-medium ${isActive ? 'bg-brand text-charcoal' : 'hover:bg-white/10'}`}
    >
      <Icon size={18} /> {label}
    </NavLink>
  ))

  return (
    <div className="min-h-screen bg-canvas font-sans text-charcoal md:flex">
      <header className="flex items-center justify-between bg-charcoal px-4 py-3 md:hidden">
        <Logo light />
        <button className="text-white" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <X /> : <Menu />}
        </button>
      </header>
      <aside className={`${open ? 'block' : 'hidden'} bg-charcoal p-4 text-slate-200 md:fixed md:inset-y-0 md:block md:w-64`}>
        <div className="mb-6 hidden md:block"><Logo light /></div>
        <p className="mb-3 px-3 text-xs uppercase tracking-wide text-slate-400">{user.role}</p>
        <nav className="space-y-1" aria-label="Dashboard">{items}</nav>
        <button
          className="mt-6 flex w-full items-center gap-3 rounded-lg px-3 py-2 font-medium hover:bg-white/10"
          onClick={() => { logout(); navigate('/') }}
        >
          <LogOut size={18} /> Log out
        </button>
      </aside>
      <div className="flex-1 md:ml-64">
        <div className="hidden items-center justify-end gap-3 border-b border-line bg-white px-6 py-3 md:flex">
          <span className="font-semibold">{user.name}</span>
        </div>
        <main className="p-5 md:p-8"><Outlet /></main>
      </div>
    </div>
  )
}