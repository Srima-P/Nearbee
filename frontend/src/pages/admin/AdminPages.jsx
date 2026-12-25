import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ShieldCheck, Star, Store, Users } from 'lucide-react'
import api from '../../services/api'
import useLoad, { act } from '../../hooks/useLoad'
import Async from '../../components/common/Async'
import EmptyState from '../../components/common/EmptyState'
import StatCard from '../../components/dashboard/StatCard'
import BusinessStatus from '../../components/business/BusinessStatus'

const Title = ({ children }) => <h1 className="text-2xl font-extrabold">{children}</h1>
const Td = ({ children }) => <td className="px-4 py-3 align-top">{children}</td>
const Table = ({ head, children }) => (
  <div className="overflow-x-auto rounded-2xl border border-line bg-white">
    <table className="w-full text-left text-sm">
      <thead className="bg-canvas"><tr>{head.map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
      <tbody className="divide-y divide-line">{children}</tbody>
    </table>
  </div>
)
const Link2 = 'font-semibold underline'
const danger = 'font-semibold text-danger underline'

export function AdminOverview() {
  const stats = useLoad('/admin/stats')
  const pending = useLoad('/admin/verifications', { status: 'pending' })
  return (
    <div className="space-y-6">
      <Title>Platform overview</Title>
      <Async state={stats}>{(s) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Total users" value={s.users} icon={Users} />
            <StatCard label="Total businesses" value={s.businesses} icon={Store} />
            <StatCard label="Pending verifications" value={s.pending_verifications} icon={ShieldCheck} />
            <StatCard label="Total reviews" value={s.reviews} icon={Star} />
          </div>
          <div className="rounded-2xl border border-line bg-white p-5">
            <h2 className="mb-3 text-lg font-bold">Businesses by category</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={s.by_category}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="total" name="Businesses" fill="#FFC928" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}</Async>
      <div className="rounded-2xl border border-line bg-white p-5">
        <h2 className="mb-3 text-lg font-bold">Recent verification requests</h2>
        <Async state={pending}>{(list) => list.length === 0 ? <p className="text-slate-600">Nothing waiting for review.</p> : (
          <ul className="space-y-2">
            {list.slice(0, 5).map((v) => <li key={v.id}><b>{v.business}</b> by {v.requester}</li>)}
          </ul>
        )}</Async>
        <Link to="/admin/verifications" className={`${Link2} mt-3 inline-block`}>Open verification queue</Link>
      </div>
    </div>
  )
}

export function AdminUsers() {
  const [role, setRole] = useState('')
  const users = useLoad('/admin/users', role ? { role } : undefined)
  const toggle = (u) => window.confirm(`${u.is_suspended ? 'Reinstate' : 'Suspend'} ${u.full_name}?`) &&
    act(api.post(`/admin/users/${u.id}/suspend`, { suspended: !u.is_suspended }), 'Account updated', users.reload)
  return (
    <div className="space-y-5">
      <Title>User management</Title>
      <select aria-label="Filter by role" className="input max-w-xs" value={role} onChange={(e) => setRole(e.target.value)}>
        <option value="">All roles</option><option value="customer">Customers</option>
        <option value="owner">Business owners</option><option value="admin">Admins</option>
      </select>
      <Async state={users}>{(list) => list.length === 0 ? <EmptyState title="No users found" /> : (
        <Table head={['Name', 'Email', 'Phone', 'Role', 'Status', 'Action']}>
          {list.map((u) => (
            <tr key={u.id}>
              <Td>{u.full_name}</Td><Td>{u.email}</Td><Td>{u.phone}</Td><Td className="capitalize">{u.role}</Td>
              <Td>{u.is_suspended ? <span className="text-danger">Suspended</span> : 'Active'}</Td>
              <Td>{u.role !== 'admin' && <button className={u.is_suspended ? Link2 : danger} onClick={() => toggle(u)}>{u.is_suspended ? 'Reinstate' : 'Suspend'}</button>}</Td>
            </tr>
          ))}
        </Table>
      )}</Async>
    </div>
  )
}

export function AdminBusinesses() {
  const [status, setStatus] = useState('')
  const list = useLoad('/admin/businesses', status ? { status } : undefined)
  const remove = (b) => window.confirm(`Delete "${b.name}" permanently?`) &&
    act(api.delete(`/admin/businesses/${b.id}`), 'Business deleted', list.reload)
  return (
    <div className="space-y-5">
      <Title>Business management</Title>
      <select aria-label="Filter by status" className="input max-w-xs" value={status} onChange={(e) => setStatus(e.target.value)}>
        <option value="">All statuses</option><option value="pending">Pending</option>
        <option value="verified">Verified</option><option value="rejected">Rejected</option>
      </select>
      <Async state={list}>{(rows) => rows.length === 0 ? <EmptyState title="No businesses found" /> : (
        <Table head={['Business', 'City', 'Owner', 'Status', 'Actions']}>
          {rows.map((b) => (
            <tr key={b.id}>
              <Td>{b.name}</Td><Td>{b.city}</Td><Td>{b.owner_id ? `User #${b.owner_id}` : 'Unclaimed'}</Td>
              <Td><BusinessStatus status={b.status} /></Td>
              <Td>
                <div className="flex gap-4">
                  {b.status === 'verified' && <Link to={`/business/${b.id}`} className={Link2}>View</Link>}
                  <button className={danger} onClick={() => remove(b)}>Delete</button>
                </div>
              </Td>
            </tr>
          ))}
        </Table>
      )}</Async>
    </div>
  )
}

export function AdminVerifications() {
  const [status, setStatus] = useState('pending')
  const list = useLoad('/admin/verifications', { status })
  const decide = (v, approve) => act(api.post(`/admin/verifications/${v.id}/decision`, { approve }),
    approve ? 'Business approved' : 'Request rejected', list.reload)
  return (
    <div className="space-y-5">
      <Title>Verification requests</Title>
      <select aria-label="Status" className="input max-w-xs" value={status} onChange={(e) => setStatus(e.target.value)}>
        <option value="pending">Pending</option><option value="verified">Approved</option><option value="rejected">Rejected</option>
      </select>
      <Async state={list}>{(rows) => rows.length === 0 ? <EmptyState title="No requests here" /> : (
        <ul className="space-y-3">
          {rows.map((v) => (
            <li key={v.id} className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-lg font-bold">{v.business}</p>
                <p className="text-sm text-slate-600">{v.requester} · {v.email} · {new Date(v.created_at).toLocaleDateString('en-IN')}</p>
                <p className="mt-1 text-sm">{v.document_url ? 'Supporting document uploaded (it cannot be viewed in the app yet)' : 'No document attached'}</p>
              </div>
              {status === 'pending' && (
                <div className="flex gap-2">
                  <button className="btn" onClick={() => decide(v, true)}>Approve</button>
                  <button className="btn-dark" onClick={() => window.confirm('Reject this request?') && decide(v, false)}>Reject</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}</Async>
    </div>
  )
}

export function AdminCategories() {
  const meta = useLoad('/meta')
  const [name, setName] = useState('')
  const add = (e) => {
    e.preventDefault()
    act(api.post('/admin/categories', { name }), 'Category added', () => { setName(''); meta.reload() })
  }
  const rename = (c) => {
    const n = window.prompt('New name', c.name)
    if (n && n.trim() !== c.name) act(api.put(`/admin/categories/${c.id}`, { name: n.trim() }), 'Category updated', meta.reload)
  }
  const remove = (c) => window.confirm(`Delete "${c.name}"?`) &&
    act(api.delete(`/admin/categories/${c.id}`), 'Category deleted', meta.reload)
  return (
    <div className="space-y-5">
      <Title>Category management</Title>
      <form onSubmit={add} className="flex max-w-md gap-2">
        <input required minLength={2} maxLength={60} className="input" placeholder="New category name" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn">Add</button>
      </form>
      <Async state={meta}>{(m) => (
        <Table head={['Category', 'Actions']}>
          {m.categories.map((c) => (
            <tr key={c.id}>
              <Td>{c.name}</Td>
              <Td><div className="flex gap-4"><button className={Link2} onClick={() => rename(c)}>Edit</button><button className={danger} onClick={() => remove(c)}>Delete</button></div></Td>
            </tr>
          ))}
        </Table>
      )}</Async>
    </div>
  )
}

export function AdminReviews() {
  const list = useLoad('/admin/reported-reviews')
  const moderate = (r, action) => act(api.post(`/admin/reviews/${r.id}/moderate`, { action }), 'Done', list.reload)
  return (
    <div className="space-y-5">
      <Title>Reported reviews</Title>
      <Async state={list}>{(rows) => rows.length === 0 ? <EmptyState title="No reported reviews" text="Nothing needs moderating." /> : (
        <ul className="space-y-3">
          {rows.map((r) => (
            <li key={r.id} className="space-y-2 rounded-2xl border border-line bg-white p-5">
              <p><b>{r.business}</b> · <span className="text-brand">{'★'.repeat(r.rating)}</span> {r.is_hidden && <span className="text-danger">(hidden)</span>}</p>
              <p>{r.body || <i>No text</i>}</p>
              <p className="text-sm text-slate-600">{r.reports} report(s): {r.reasons}</p>
              <div className="flex flex-wrap gap-3">
                <button className="btn-dark" onClick={() => moderate(r, 'hide')}>Hide review</button>
                <button className="btn" onClick={() => moderate(r, 'dismiss')}>Dismiss report</button>
                <button className={danger} onClick={() => window.confirm('Delete this review?') && moderate(r, 'delete')}>Delete review</button>
              </div>
            </li>
          ))}
        </ul>
      )}</Async>
    </div>
  )
}

export function AdminFeatured() {
  const biz = useLoad('/admin/businesses', { status: 'verified' })
  const pub = useLoad('/businesses', { limit: 50 })
  const [f, setF] = useState({ business: '', badge: 'Featured', priority: 0, ends: '' })
  const reload = () => { biz.reload(); pub.reload() }
  const save = (e) => {
    e.preventDefault()
    act(api.put(`/admin/featured/${f.business}`, {
      badge: f.badge, priority: Number(f.priority), ends_at: f.ends ? `${f.ends}T23:59:00` : null,
    }), 'Featured settings saved', reload)
  }
  const remove = (b) => act(api.delete(`/admin/featured/${b.id}`), 'Removed from featured', reload)
  return (
    <div className="space-y-6">
      <Title>Featured businesses</Title>
      <Async state={biz}>{(list) => (
        <form onSubmit={save} className="grid max-w-2xl gap-3 rounded-2xl border border-line bg-white p-5 sm:grid-cols-2">
          <select required aria-label="Business" className="input sm:col-span-2" value={f.business} onChange={(e) => setF({ ...f, business: e.target.value })}>
            <option value="">Select a verified business</option>
            {list.map((b) => <option key={b.id} value={b.id}>{b.name} ({b.city})</option>)}
          </select>
          <label className="text-sm font-semibold">Badge
            <input required maxLength={30} className="input mt-1" value={f.badge} onChange={(e) => setF({ ...f, badge: e.target.value })} /></label>
          <label className="text-sm font-semibold">Priority (higher ranks first)
            <input type="number" className="input mt-1" value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })} /></label>
          <label className="text-sm font-semibold">End date (optional)
            <input type="date" className="input mt-1" value={f.ends} onChange={(e) => setF({ ...f, ends: e.target.value })} /></label>
          <div className="flex items-end"><button className="btn w-full">Save featured settings</button></div>
        </form>
      )}</Async>
      <h2 className="text-xl font-bold">Currently featured</h2>
      <Async state={pub}>{(list) => {
        const rows = list.filter((b) => b.featured)
        return rows.length === 0 ? <EmptyState title="No featured businesses" /> : (
          <Table head={['Business', 'Badge', 'Priority', 'Action']}>
            {rows.map((b) => (
              <tr key={b.id}><Td>{b.name}</Td><Td>{b.badge}</Td><Td>{b.priority}</Td>
                <Td><button className={danger} onClick={() => remove(b)}>Remove</button></Td></tr>
            ))}
          </Table>
        )
      }}</Async>
    </div>
  )
}