import { Link } from 'react-router-dom'
import Photo from '../../components/common/Photo'
import { IMG } from '../../utils/photos'

const SUPPORT_EMAIL = 'srima.2401236@srec.ac.in' // replace with your real support address

function Doc({ title, children }) {
  return (
    <div className="mx-auto max-w-3xl space-y-4 px-5 py-14">
      <h1 className="text-4xl font-extrabold">{title}</h1>
      {children}
    </div>
  )
}
const H = ({ children }) => <h2 className="pt-4 text-xl font-bold">{children}</h2>
const P = ({ children }) => <p className="text-slate-700">{children}</p>

const Step = ({ n, title, text }) => (
  <div className="rounded-2xl border border-line bg-white p-6">
    <span className="mb-3 flex h-9 w-9 items-center justify-center rounded-full bg-brand font-extrabold">{n}</span>
    <h3 className="font-bold">{title}</h3>
    <p className="mt-1 text-sm text-slate-600">{text}</p>
  </div>
)

export function About() {
  return (
    <>
      <Photo srcs={[IMG.hero]} className="px-5 py-20 text-center text-white">
        <div className="absolute inset-0 bg-charcoal/70" />
        <div className="relative mx-auto max-w-2xl">
          <h1 className="text-4xl font-extrabold">About Nearbee</h1>
          <p className="mt-3 text-lg text-slate-200">Find Nearby. Choose Better.</p>
        </div>
      </Photo>

      <section className="mx-auto max-w-4xl space-y-4 px-5 py-12">
        <h2 className="text-2xl font-extrabold">Our mission</h2>
        <P>
          Nearbee connects people across Tamil Nadu with the local businesses around them, from neighbourhood
          restaurants and clinics to workshops and salons. We help customers decide with real details, hours,
          photos and honest reviews, and we help small businesses get found without paying for advertising.
        </P>
      </section>

      <section className="mx-auto grid max-w-5xl gap-6 px-5 pb-12 md:grid-cols-2">
        <div className="overflow-hidden rounded-2xl bg-white">
          <Photo srcs={[IMG.auth]} className="h-56" />
          <div className="space-y-2 p-6">
            <h3 className="text-xl font-bold">For customers</h3>
            <P>Search by name, service or category, filter by district, rating and opening hours, then call or get directions in one tap. Save favourites and share your experience in reviews.</P>
          </div>
        </div>
        <div className="overflow-hidden rounded-2xl bg-white">
          <Photo srcs={[IMG.owner]} className="h-56" />
          <div className="space-y-2 p-6">
            <h3 className="text-xl font-bold">For business owners</h3>
            <P>List your business for free, add your hours, services and photos, and reply to customer reviews. Every listing is checked by our team before it goes live, which keeps the directory trustworthy.</P>
          </div>
        </div>
      </section>

      <section className="bg-white px-5 py-12">
        <div className="mx-auto max-w-5xl">
          <h2 className="mb-6 text-2xl font-extrabold">How it works</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <Step n="1" title="Search" text="Tell us what you need and where." />
            <Step n="2" title="Compare" text="Check ratings, hours, services and photos." />
            <Step n="3" title="Visit" text="Call, get directions and leave a review." />
          </div>
        </div>
      </section>

      <section className="px-5 py-14 text-center">
        <h2 className="text-2xl font-extrabold">Ready to get started?</h2>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link to="/search" className="btn-dark">Explore businesses</Link>
          <Link to="/register?role=owner" className="btn">List your business</Link>
        </div>
      </section>
    </>
  )
}

export function Contact() {
  return (
    <Doc title="Contact us">
      <P>Questions, feedback or a problem with a listing? Email us and we will get back to you.</P>
      <p><a className="btn" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a></p>
      <P>To report an inappropriate review, log in and use the Report link under the review.</P>
    </Doc>
  )
}

export function Privacy() {
  return (
    <Doc title="Privacy policy">
      <H>What we collect</H>
      <P>Your name, email address, phone number and password when you register. Your password is stored only in encrypted (hashed) form. We also store your reviews, favourites, and, for business owners, the listing details, photos and verification documents you upload.</P>
      <H>How we use it</H>
      <P>To run your account, show your reviews and listings, verify businesses and keep the platform safe. Business details and reviews are public. Your email and phone number are not shown to other users.</P>
      <H>Your choices</H>
      <P>You can edit or delete your reviews at any time. To close your account or delete your data, contact us.</P>
    </Doc>
  )
}

export function Terms() {
  return (
    <Doc title="Terms of use">
      <H>Using Nearbee</H>
      <P>Provide accurate information, keep your password private, and do not misuse the service.</P>
      <H>Listings</H>
      <P>Business owners are responsible for the accuracy of their listings. Listings are reviewed by an administrator before they appear publicly, and may be rejected or removed if they are false, duplicated or inappropriate.</P>
      <H>Reviews</H>
      <P>Reviews must be honest and based on your own experience. Reviews that are abusive, fake or off-topic may be hidden or deleted, and accounts that repeatedly break these rules may be suspended.</P>
    </Doc>
  )
}