import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import api, { errorText } from '../services/api'
import { homeFor, useAuth } from '../AuthContext'
import Logo from '../components/common/Logo'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '', remember: false })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const { data } = await api.post('/auth/login', { email: form.email, password: form.password })
      login(data.token, data.user, form.remember)
      toast.success('Welcome back!')
      navigate(location.state?.from?.pathname || homeFor(data.user.role), { replace: true })
    } catch (err) {
      setError(errorText(err))
    }
    setBusy(false)
  }

  return (
    <div className="mx-auto max-w-md px-5 py-14">
      <form onSubmit={submit} className="space-y-4 rounded-2xl border border-line bg-white p-8 shadow-sm">
        <div className="flex justify-center"><Logo /></div>
        <h1 className="text-center text-3xl font-extrabold">Welcome back</h1>
        <p className="text-center text-slate-600">Sign in to your account.</p>
        <label className="block text-sm font-semibold">Email address
          <input type="email" required autoComplete="email" className="input mt-1"
            value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </label>
        <label className="block text-sm font-semibold">Password
          <input type="password" required autoComplete="current-password" className="input mt-1"
            value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </label>
        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.remember}
              onChange={(e) => setForm({ ...form, remember: e.target.checked })} />
            Remember me
          </label>
          <Link to="/forgot-password" className="underline">Forgot password?</Link>
        </div>
        {error && <p role="alert" className="rounded bg-red-100 px-3 py-2 text-sm text-danger">{error}</p>}
        <button className="btn-dark w-full" disabled={busy}>{busy ? 'Signing in…' : 'Login'}</button>
        <p className="text-center text-sm">
          Don't have an account? <Link to="/register" className="font-semibold underline">Register</Link>
        </p>
      </form>
    </div>
  )
}