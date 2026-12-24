import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api, { errorText } from '../services/api'
import Logo from '../components/common/Logo'
import AuthShell from '../components/common/AuthShell'

export default function Register() {
  const [params] = useSearchParams()
  const [form, setForm] = useState({
    full_name: '', email: '', phone: '', password: '', confirm_password: '',
    role: params.get('role') === 'owner' ? 'owner' : 'customer',
  })
  const [error, setError] = useState('')
  const [done, setDone] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    if (form.password !== form.confirm_password) return setError('Passwords do not match')
    setBusy(true)
    setError('')
    try {
      const res = await api.post('/auth/register', form)
      setDone(res.data.message)
    } catch (err) {
      setError(errorText(err))
    }
    setBusy(false)
  }

  const field = (k, label, type = 'text', extra = {}) => (
    <label className="block text-sm font-semibold">{label}
      <input type={type} required className="input mt-1" value={form[k]} onChange={set(k)} {...extra} />
    </label>
  )

  return (
    <AuthShell>
      {done ? (
        <div className="w-full max-w-md text-center">
          <h1 className="mb-3 text-3xl font-extrabold">Account created</h1>
          <p className="mb-6 text-slate-600">{done}</p>
          <Link to="/login" className="btn-dark">Go to login</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="w-full max-w-md space-y-4">
          <Logo />
          <h1 className="text-3xl font-extrabold">Create account</h1>
          {field('full_name', 'Full name', 'text', { minLength: 2, maxLength: 80, autoComplete: 'name' })}
          {field('email', 'Email address', 'email', { autoComplete: 'email' })}
          {field('phone', 'Phone number', 'tel', {
            pattern: '[6-9][0-9]{9}', title: 'A 10-digit mobile number starting with 6, 7, 8 or 9', autoComplete: 'tel',
          })}
          {field('password', 'Password (8+ characters)', 'password', { minLength: 8, maxLength: 72, autoComplete: 'new-password' })}
          {field('confirm_password', 'Confirm password', 'password', { autoComplete: 'new-password' })}
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Select account type</legend>
            {[['customer', 'Customer'], ['owner', 'Business owner']].map(([v, l]) => (
              <label key={v}
                className={`mb-2 flex items-center gap-3 rounded-lg border p-3 ${form.role === v ? 'border-charcoal bg-brand/10' : 'border-line'}`}>
                <input type="radio" name="role" value={v} checked={form.role === v} onChange={set('role')} />
                {l}
              </label>
            ))}
          </fieldset>
          {error && <p role="alert" className="rounded bg-red-100 px-3 py-2 text-sm text-danger">{error}</p>}
          <button className="btn-dark w-full" disabled={busy}>{busy ? 'Creating account…' : 'Register'}</button>
          <p className="text-center text-sm">
            Already have an account? <Link to="/login" className="font-semibold underline">Login</Link>
          </p>
        </form>
      )}
    </AuthShell>
  )
}