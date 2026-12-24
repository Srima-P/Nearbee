import { useState } from 'react'
import { Link, Outlet, useNavigate } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import Logo from '../components/common/Logo'
import { homeFor, useAuth } from '../AuthContext'

function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const link = 'rounded px-2 py-1 font-medium hover:text-black focus:outline-none focus-visible:ring-2 focus-visible:ring-brand'
  const close = () => setOpen(false)

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3" aria-label="Main">
        <Logo />
        <button className="rounded p-2 md:hidden" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <X /> : <Menu />}
        </button>
        <div className={`${open ? 'flex' : 'hidden'} absolute left-0 top-full w-full flex-col gap-3 border-b border-line bg-white px-5 pb-5 md:static md:flex md:w-auto md:flex-row md:items-center md:gap-5 md:border-0 md:p-0`}>
          <Link className={link} to="/" onClick={close}>Home</Link>
          <Link className={link} to="/search" onClick={close}>Explore</Link>
          <Link className={link} to="/#categories" onClick={close}>Categories</Link>
          <Link className={link} to="/about" onClick={close}>About</Link>
          {user ? (
            <>
              <Link className="btn" to={homeFor(user.role)} onClick={close}>Dashboard</Link>
              <button className={link} onClick={() => { logout(); close(); navigate('/') }}>Log out</button>
            </>
          ) : (
            <>
              <Link className={link} to="/login" onClick={close}>Login</Link>
              <Link className="btn" to="/register" onClick={close}>Register</Link>
            </>
          )}
        </div>
      </nav>
    </header>
  )
}

function Footer() {
  return (
    <footer className="bg-charcoal text-slate-300">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 md:flex-row md:items-center md:justify-between">
        <div>
          <Logo light />
          <p className="mt-1 text-sm">Find Nearby. Choose Better.</p>
        </div>
        <div className="flex flex-wrap gap-5 text-sm">
          <Link to="/about">About</Link>
          <Link to="/contact">Contact</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
        </div>
        <p className="text-sm">© {new Date().getFullYear()} Nearbee, Tamil Nadu</p>
      </div>
    </footer>
  )
}

export default function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas font-sans text-charcoal">
      <Navbar />
      <main className="flex-1"><Outlet /></main>
      <Footer />
    </div>
  )
}