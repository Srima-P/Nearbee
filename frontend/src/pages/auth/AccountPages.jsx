import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api, { errorText } from '../../services/api'

function Card({ title, text, children }) {
  return (
    <div className="mx-auto max-w-md px-5 py-14">
      <div className="rounded-2xl border border-line bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-extrabold">{title}</h1>
        {text && <p className="mb-5 mt-1 text-slate-600">{text}</p>}
        {children}
      </div>
    </div>
  )
}

function useAction(fn) {
  const [s, set] = useState({ busy: false, ok: '', err: '' })
  const run = async (e) => {
    e.preventDefault()
    set({ busy: true, ok: '', err: '' })
    try {
      const res = await fn()
      set({ busy: false, ok: res.data.message, err: '' })
    } catch (x) {
      set({ busy: false, ok: '', err: errorText(x) })
    }
  }
  return [s, run]
}

function Result({ s, children }) {
  return (
    <>
      {s.err && <p role="alert" className="mt-4 rounded bg-red-100 px-3 py-2 text-sm text-danger">{s.err}</p>}
      {s.ok && <p role="status" className="mt-4 rounded bg-green-100 px-3 py-2 text-sm text-success">{s.ok}</p>}
      {s.ok && children}
    </>
  )
}

export function VerifyEmail() {
  const [params] = useSearchParams()
  const [token, setToken] = useState(params.get('token') || '')
  const [s, run] = useAction(() => api.post('/auth/verify', { token }))
  return (
    <Card title="Verify your email" text="Verify your email address to activate your account.">
      <form onSubmit={run} className="space-y-4">
        <label className="block text-sm font-semibold">Verification token
          <input required className="input mt-1" value={token} onChange={(e) => setToken(e.target.value)} />
        </label>
        <button className="btn-dark w-full" disabled={s.busy}>{s.busy ? 'Verifying…' : 'Verify'}</button>
      </form>
      <Result s={s}><Link to="/login" className="btn mt-4 w-full">Go to login</Link></Result>
    </Card>
  )
}

export function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [s, run] = useAction(() => api.post('/auth/forgot', { email }))
  return (
    <Card title="Forgot password" text="Enter your registered email address.">
      <form onSubmit={run} className="space-y-4">
        <label className="block text-sm font-semibold">Email
          <input type="email" required className="input mt-1" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <button className="btn-dark w-full" disabled={s.busy}>{s.busy ? 'Sending…' : 'Send reset link'}</button>
      </form>
      <Result s={s} />
      <p className="mt-4 text-center text-sm"><Link to="/login" className="font-semibold underline">Back to login</Link></p>
    </Card>
  )
}

export function ResetPassword() {
  const [params] = useSearchParams()
  const [f, setF] = useState({ password: '', confirm: '' })
  const [local, setLocal] = useState('')
  const [s, run] = useAction(() => api.post('/auth/reset', { token: params.get('token'), password: f.password }))
  const submit = (e) => {
    if (f.password !== f.confirm) { e.preventDefault(); return setLocal('Passwords do not match') }
    setLocal('')
    run(e)
  }
  return (
    <Card title="Reset password" text="Choose a new password.">
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm font-semibold">New password
          <input type="password" required minLength={8} maxLength={72} className="input mt-1" value={f.password}
            onChange={(e) => setF({ ...f, password: e.target.value })} />
        </label>
        <label className="block text-sm font-semibold">Confirm password
          <input type="password" required className="input mt-1" value={f.confirm}
            onChange={(e) => setF({ ...f, confirm: e.target.value })} />
        </label>
        {local && <p role="alert" className="rounded bg-red-100 px-3 py-2 text-sm text-danger">{local}</p>}
        <button className="btn-dark w-full" disabled={s.busy}>{s.busy ? 'Saving…' : 'Reset password'}</button>
      </form>
      <Result s={s}><Link to="/login" className="btn mt-4 w-full">Go to login</Link></Result>
    </Card>
  )
}