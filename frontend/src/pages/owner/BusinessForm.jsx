import { useEffect, useState } from 'react'
import { Plus, X } from 'lucide-react'
import toast from 'react-hot-toast'
import api, { errorText } from '../../services/api'

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const STEPS = ['Basic info', 'Location', 'Contact', 'Services & hours', 'Review']
const blankHours = () => DAYS.map(() => ({ on: false, opens: '09:00', closes: '18:00' }))

export const emptyForm = () => ({
  name: '', category_id: '', description: '', district: '', city_id: '', locality_id: '',
  address: '', pincode: '', latitude: '', longitude: '', phone: '', email: '', website: '',
  instagram: '', facebook: '', services: [], hours: blankHours(),
})

function fromBusiness(b, cities) {
  const hours = blankHours()
  b.hours.forEach((h) => { hours[h.day] = { on: true, opens: h.opens.slice(0, 5), closes: h.closes.slice(0, 5) } })
  return {
    ...emptyForm(),
    name: b.name, category_id: String(b.category_id), description: b.description || '',
    district: String(cities.find((c) => c.id === b.city_id)?.district_id || ''), city_id: String(b.city_id),
    address: b.address, pincode: b.pincode || '', latitude: b.latitude ?? '', longitude: b.longitude ?? '',
    phone: b.phone || '', email: b.email || '', website: b.website || '',
    instagram: b.social_links?.instagram || '', facebook: b.social_links?.facebook || '',
    services: b.services, hours,
  }
}

const num = (v) => (v === '' || v == null ? null : Number(v))
const str = (v) => (String(v).trim() === '' ? null : String(v).trim())

function toPayload(f) {
  const social = {}
  if (f.instagram.trim()) social.instagram = f.instagram.trim()
  if (f.facebook.trim()) social.facebook = f.facebook.trim()
  return {
    name: f.name.trim(), category_id: Number(f.category_id), city_id: Number(f.city_id),
    locality_id: num(f.locality_id), description: str(f.description), phone: str(f.phone),
    email: str(f.email), website: str(f.website), address: f.address.trim(), pincode: str(f.pincode),
    latitude: num(f.latitude), longitude: num(f.longitude), social_links: social, services: f.services,
    hours: f.hours.map((h, day) => ({ day, ...h })).filter((h) => h.on)
      .map(({ day, opens, closes }) => ({ day, opens, closes })),
  }
}

const Field = ({ label, children }) => <label className="block text-sm font-semibold">{label}{children}</label>

export default function BusinessForm({ business, submitLabel, onSubmit, busy }) {
  const [meta, setMeta] = useState({ districts: [], cities: [], localities: [], categories: [] })
  const [f, setF] = useState(emptyForm())
  const [step, setStep] = useState(0)
  const [svc, setSvc] = useState('')

  useEffect(() => {
    api.get('/meta').then((r) => {
      setMeta(r.data)
      if (business) setF(fromBusiness(business, r.data.cities))
    }).catch((e) => toast.error(errorText(e)))
  }, [business])

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const cities = meta.cities.filter((c) => String(c.district_id) === f.district)
  const localities = meta.localities.filter((c) => String(c.city_id) === f.city_id)
  const setHour = (i, patch) => setF({ ...f, hours: f.hours.map((h, j) => (j === i ? { ...h, ...patch } : h)) })
  const addService = () => {
    const v = svc.trim()
    if (v && !f.services.includes(v)) setF({ ...f, services: [...f.services, v] })
    setSvc('')
  }
  const locate = () =>
    navigator.geolocation?.getCurrentPosition(
      (p) => setF({ ...f, latitude: p.coords.latitude.toFixed(6), longitude: p.coords.longitude.toFixed(6) }),
      () => toast.error('Allow location access, or type the coordinates'),
    )
  const submit = (e) => {
    e.preventDefault()
    if (step < 4) { setStep(step + 1); window.scrollTo(0, 0) } else onSubmit(toPayload(f))
  }
  const name = (list, id) => list.find((x) => String(x.id) === String(id))?.name || '–'

  return (
    <form onSubmit={submit} className="max-w-2xl space-y-5 rounded-2xl border border-line bg-white p-6">
      <ol className="flex flex-wrap gap-2 text-sm">
        {STEPS.map((s, i) => (
          <li key={s} className={`rounded-full px-3 py-1 font-semibold ${i === step ? 'bg-brand' : i < step ? 'bg-green-100 text-success' : 'bg-canvas text-slate-500'}`}>
            {i + 1}. {s}
          </li>
        ))}
      </ol>

      {step === 0 && (
        <>
          <Field label="Business name">
            <input required minLength={2} maxLength={120} className="input mt-1" value={f.name} onChange={set('name')} />
          </Field>
          <Field label="Category">
            <select required className="input mt-1" value={f.category_id} onChange={set('category_id')}>
              <option value="">Select category</option>
              {meta.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Description">
            <textarea rows={4} maxLength={2000} className="input mt-1" value={f.description} onChange={set('description')} />
          </Field>
        </>
      )}

      {step === 1 && (
        <>
          <Field label="District">
            <select required className="input mt-1" value={f.district}
              onChange={(e) => setF({ ...f, district: e.target.value, city_id: '', locality_id: '' })}>
              <option value="">Select district</option>
              {meta.districts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </Field>
          <Field label="City">
            <select required className="input mt-1" value={f.city_id}
              onChange={(e) => setF({ ...f, city_id: e.target.value, locality_id: '' })}>
              <option value="">Select city</option>
              {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          {localities.length > 0 && (
            <Field label="Locality (optional)">
              <select className="input mt-1" value={f.locality_id} onChange={set('locality_id')}>
                <option value="">None</option>
                {localities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
          )}
          <Field label="Address">
            <input required minLength={5} maxLength={300} className="input mt-1" value={f.address} onChange={set('address')} />
          </Field>
          <Field label="Pincode">
            <input pattern="6[0-9]{5}" title="6 digits starting with 6" className="input mt-1" value={f.pincode} onChange={set('pincode')} />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Latitude (8 to 14)">
              <input type="number" step="any" min="8" max="14" className="input mt-1" value={f.latitude} onChange={set('latitude')} />
            </Field>
            <Field label="Longitude (76 to 81)">
              <input type="number" step="any" min="76" max="81" className="input mt-1" value={f.longitude} onChange={set('longitude')} />
            </Field>
          </div>
          <button type="button" onClick={locate} className="text-sm font-semibold underline">Use my current location</button>
          <p className="text-xs text-slate-500">Coordinates put your business on the map and enable distance sorting.</p>
        </>
      )}

      {step === 2 && (
        <>
          <Field label="Phone (10 digits)">
            <input type="tel" pattern="[6-9][0-9]{9}" title="10-digit mobile number" className="input mt-1" value={f.phone} onChange={set('phone')} />
          </Field>
          <Field label="Business email">
            <input type="email" className="input mt-1" value={f.email} onChange={set('email')} />
          </Field>
          <Field label="Website (starts with http)">
            <input type="url" pattern="https?://.*" className="input mt-1" value={f.website} onChange={set('website')} />
          </Field>
          <Field label="Instagram link">
            <input className="input mt-1" value={f.instagram} onChange={set('instagram')} />
          </Field>
          <Field label="Facebook link">
            <input className="input mt-1" value={f.facebook} onChange={set('facebook')} />
          </Field>
        </>
      )}

      {step === 3 && (
        <>
          <div>
            <p className="text-sm font-semibold">Services</p>
            <div className="mt-1 flex gap-2">
              <input className="input" placeholder="e.g. Home delivery" value={svc}
                onChange={(e) => setSvc(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addService() } }} />
              <button type="button" onClick={addService} className="btn-dark gap-1"><Plus size={16} /> Add</button>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {f.services.map((s) => (
                <span key={s} className="flex items-center gap-1 rounded-full bg-brand/20 px-3 py-1 text-sm font-medium">
                  {s}
                  <button type="button" aria-label={`Remove ${s}`} onClick={() => setF({ ...f, services: f.services.filter((x) => x !== s) })}><X size={14} /></button>
                </span>
              ))}
            </div>
          </div>
          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-semibold">Opening hours</p>
              <button type="button" className="text-sm underline"
                onClick={() => setF({ ...f, hours: f.hours.map(() => ({ ...f.hours[0] })) })}>Copy Monday to all days</button>
            </div>
            <div className="space-y-2">
              {DAYS.map((d, i) => (
                <div key={d} className="flex flex-wrap items-center gap-3">
                  <label className="flex w-36 items-center gap-2">
                    <input type="checkbox" checked={f.hours[i].on} onChange={(e) => setHour(i, { on: e.target.checked })} /> {d}
                  </label>
                  {f.hours[i].on ? (
                    <>
                      <input type="time" required aria-label={`${d} opens`} className="input w-auto" value={f.hours[i].opens} onChange={(e) => setHour(i, { opens: e.target.value })} />
                      <span>to</span>
                      <input type="time" required aria-label={`${d} closes`} className="input w-auto" value={f.hours[i].closes} onChange={(e) => setHour(i, { closes: e.target.value })} />
                    </>
                  ) : <span className="text-slate-500">Closed</span>}
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {step === 4 && (
        <dl className="space-y-2 text-sm">
          {[
            ['Name', f.name], ['Category', name(meta.categories, f.category_id)], ['Description', f.description || '–'],
            ['Location', `${name(meta.cities, f.city_id)}, ${name(meta.districts, f.district)}`],
            ['Address', `${f.address}${f.pincode ? `, ${f.pincode}` : ''}`],
            ['Coordinates', f.latitude !== '' ? `${f.latitude}, ${f.longitude}` : '–'],
            ['Phone', f.phone || '–'], ['Email', f.email || '–'], ['Website', f.website || '–'],
            ['Services', f.services.join(', ') || '–'],
          ].map(([k, v]) => (
            <div key={k} className="flex gap-3"><dt className="w-28 shrink-0 font-semibold">{k}</dt><dd>{v}</dd></div>
          ))}
          <div className="flex gap-3">
            <dt className="w-28 shrink-0 font-semibold">Hours</dt>
            <dd>{f.hours.map((h, i) => <div key={i}>{DAYS[i]}: {h.on ? `${h.opens} to ${h.closes}` : 'Closed'}</div>)}</dd>
          </div>
        </dl>
      )}

      <div className="flex justify-between pt-2">
        <button type="button" className="btn-dark" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</button>
        <button className="btn" disabled={busy}>{step < 4 ? 'Next' : busy ? 'Saving…' : submitLabel}</button>
      </div>
    </form>
  )
}