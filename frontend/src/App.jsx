import { Link, Route, Routes } from 'react-router-dom'
import PublicLayout from './layouts/PublicLayout'
import DashboardLayout from './layouts/DashboardLayout'
import ProtectedRoute from './routes/ProtectedRoute'
import Landing from './pages/public/Landing'
import Search from './pages/public/Search'
import BusinessDetails from './pages/public/BusinessDetails'
import { About, Contact, Privacy, Terms } from './pages/public/InfoPages'
import Login from './pages/Login'
import Register from './pages/Register'
import { ForgotPassword, ResetPassword, VerifyEmail } from './pages/auth/AccountPages'
import { MyBusinesses, OwnerOverview } from './pages/owner/OwnerPages'
import { AddBusiness, ManageBusiness, OwnerReviews } from './pages/owner/OwnerBusinessPages'
import Notifications from './pages/common/Notifications'
import {
  AdminBusinesses, AdminCategories, AdminFeatured, AdminOverview, AdminReviews, AdminUsers, AdminVerifications,
} from './pages/admin/AdminPages'
import { CustomerOverview, Favourites, MyReviews, Profile } from './pages/customer/CustomerPages'

const Soon = () => (
  <div className="mx-auto max-w-xl px-5 py-24 text-center">
    <h1 className="mb-3 text-3xl font-extrabold">Page not found</h1>
    <p className="mb-6 text-slate-600">We couldn't find that page.</p>
    <Link to="/" className="btn">Back to home</Link>
  </div>
)

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Landing />} />
        <Route path="/search" element={<Search />} />
        <Route path="/business/:id" element={<BusinessDetails />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/verify" element={<VerifyEmail />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/forgot" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/reset" element={<ResetPassword />} />
        <Route path="*" element={<Soon />} />
      </Route>

      <Route element={<ProtectedRoute role="owner" />}>
        <Route element={<DashboardLayout />}>
          <Route path="/owner/dashboard" element={<OwnerOverview />} />
          <Route path="/owner/businesses" element={<MyBusinesses />} />
          <Route path="/owner/businesses/new" element={<AddBusiness />} />
          <Route path="/owner/businesses/:id" element={<ManageBusiness />} />
          <Route path="/owner/reviews" element={<OwnerReviews />} />
          <Route path="/owner/notifications" element={<Notifications />} />
          <Route path="/owner/*" element={<Soon />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute role="customer" />}>
        <Route element={<DashboardLayout />}>
          <Route path="/customer/dashboard" element={<CustomerOverview />} />
          <Route path="/customer/favourites" element={<Favourites />} />
          <Route path="/customer/reviews" element={<MyReviews />} />
          <Route path="/customer/notifications" element={<Notifications />} />
          <Route path="/customer/profile" element={<Profile />} />
          <Route path="/customer/*" element={<Soon />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute role="admin" />}>
        <Route element={<DashboardLayout />}>
          <Route path="/admin/dashboard" element={<AdminOverview />} />
          <Route path="/admin/users" element={<AdminUsers />} />
          <Route path="/admin/businesses" element={<AdminBusinesses />} />
          <Route path="/admin/verifications" element={<AdminVerifications />} />
          <Route path="/admin/categories" element={<AdminCategories />} />
          <Route path="/admin/reviews" element={<AdminReviews />} />
          <Route path="/admin/featured" element={<AdminFeatured />} />
          <Route path="/admin/*" element={<Soon />} />
        </Route>
      </Route>
    </Routes>
  )
}