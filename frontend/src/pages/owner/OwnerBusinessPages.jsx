import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import api, { errorText } from '../../services/api'
import BusinessForm from './BusinessForm'
import BusinessStatus from '../../components/business/BusinessStatus'
import EmptyState from '../../components/common/EmptyState'

export function AddBusiness() {
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const save = async (payload) => {
    setBusy(true)
    try {
      const { data } = await api.post('/owner/businesses', payload)
      toast.success('Business submitted')
      navigate(`/owner/businesses/${data.id}`)
    } catch (e) { toast.error(errorText(e)) }
    setBusy(false)
  }
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">Add your business</h1>
      <BusinessForm submitLabel="Submit business" onSubmit={save} busy={busy} />
    </div>
  )
}

export function ManageBusiness() {
  const { id } = useParams()
  const [biz, setBiz] = useState(null)
  const [detail, setDetail] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [file, setFile] = useState(null)

  useEffect(() => {
    api.get('/owner/businesses').then(async (r) => {
      const b = r.data.find((x) => x.id === Number(id))
      if (!b) return setError('Business not found')
      setBiz(b)
      if (b.status === 'verified') setDetail((await api.get(`/businesses/${id}`)).data)
    }).catch((e) => setError(errorText(e)))
  }, [id])

  const save = async (payload) => {
    setBusy(true)
    try {
      await api.put(`/owner/businesses/${id}`, payload)
      toast.success('Changes saved')
    } catch (e) { toast.error(errorText(e)) }
    setBusy(false)
  }

  const verify = async (e) => {
    e.preventDefault()
    if (file && file.size > 3 * 1024 * 1024) return toast.error('File must be 3 MB or smaller')
    const fd = new FormData()
    if (file) fd.append('file', file)
    try {
      toast.success((await api.post(`/owner/businesses/${id}/verification`, fd)).data.message)
    } catch (err) { toast.error(errorText(err)) }
  }

  if (error) return <EmptyState title="Something went wrong" text={error}><Link to="/owner/businesses" className="btn">Back</Link></EmptyState>
  if (!biz) return <div className="h-40 animate-pulse rounded-2xl bg-line" />

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-extrabold">{biz.name}</h1>
        <BusinessStatus status={biz.status} />
        {biz.status === 'verified' && <Link to={`/business/${id}`} className="btn-dark">View listing</Link>}
        <Link to="/owner/reviews" className="underline">Reviews</Link>
      </div>

      {biz.status !== 'verified' && (
        <form onSubmit={verify} className="max-w-2xl space-y-3 rounded-2xl border border-line bg-white p-6">
          <h2 className="text-xl font-bold">Business verification</h2>
          <p className="text-slate-600">
            An administrator checks every business before it goes public. Upload a supporting document, such as a trade licence,
            GST certificate or shop photo (JPG, PNG or PDF, up to 3 MB), then submit your request.
          </p>
          <input type="file" accept=".jpg,.jpeg,.png,.pdf" onChange={(e) => setFile(e.target.files[0] || null)} />
          <div><button className="btn">Submit verification request</button></div>
          {biz.status === 'rejected' && <p className="text-danger">Your last request was rejected. Update your details and submit again.</p>}
        </form>
      )}

      {biz.status === 'verified' ? (
        detail ? (
          <>
            <h2 className="text-xl font-bold">Edit details</h2>
            <p className="max-w-2xl text-sm text-slate-600">Re-select your locality if you use one, because saving replaces it.</p>
            <BusinessForm business={detail} submitLabel="Save changes" onSubmit={save} busy={busy} />
          </>
        ) : <div className="h-40 animate-pulse rounded-2xl bg-line" />
      ) : (
        <p className="max-w-2xl rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">
          You can edit this listing's details after an administrator approves it.
        </p>
      )}
    </div>
  )
}

function ReviewItem({ r }) {
  const [reply, setReply] = useState(r.reply || '')
  const send = async (e) => {
    e.preventDefault()
    try {
      await api.post(`/owner/reviews/${r.id}/reply`, { body: reply })
      toast.success('Reply saved')
    } catch (err) { toast.error(errorText(err)) }
  }
  return (
    <li className="space-y-2 rounded-2xl border border-line bg-white p-5">
      <p><span className="text-brand">{'★'.repeat(r.rating)}</span><span className="text-line">{'★'.repeat(5 - r.rating)}</span> <b>{r.author}</b></p>
      {r.body && <p>{r.body}</p>}
      <form onSubmit={send} className="flex flex-col gap-2 sm:flex-row">
        <input required maxLength={1000} className="input" placeholder="Write a public reply" value={reply} onChange={(e) => setReply(e.target.value)} />
        <button className="btn-dark">{r.reply ? 'Update reply' : 'Reply'}</button>
      </form>
    </li>
  )
}

export function OwnerReviews() {
  const [list, setList] = useState(null)
  const [sel, setSel] = useState('')
  const [reviews, setReviews] = useState(null)

  useEffect(() => {
    api.get('/owner/businesses').then((r) => { setList(r.data); if (r.data[0]) setSel(String(r.data[0].id)) })
      .catch((e) => { toast.error(errorText(e)); setList([]) })
  }, [])
  useEffect(() => {
    if (!sel) return
    setReviews(null)
    api.get(`/owner/businesses/${sel}/reviews`).then((r) => setReviews(r.data))
      .catch((e) => { toast.error(errorText(e)); setReviews([]) })
  }, [sel])

  if (list && list.length === 0) return <EmptyState title="No businesses yet" text="Reviews appear here once customers review your business." />
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">Customer reviews</h1>
      {list && (
        <select aria-label="Business" className="input max-w-sm" value={sel} onChange={(e) => setSel(e.target.value)}>
          {list.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
      )}
      {reviews === null ? <div className="h-24 animate-pulse rounded-2xl bg-line" />
        : reviews.length === 0 ? <EmptyState title="No reviews yet" />
        : <ul className="space-y-3">{reviews.map((r) => <ReviewItem key={r.id} r={r} />)}</ul>}
    </div>
  )
}
