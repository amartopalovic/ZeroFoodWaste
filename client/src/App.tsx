import { Route, Routes } from 'react-router'
import { lazyPage } from './components/layout/lazyPage.tsx'
import Layout from './components/layout/Layout.tsx'
import ProtectedRoute from './components/layout/ProtectedRoute.tsx'
import HomePage from './pages/home/HomePage.tsx'

// The homepage is what most visitors open first, so only its code is always there.
const ForgotPasswordPage = lazyPage(
  () => import('./pages/auth/ForgotPasswordPage.tsx'),
)
const LoginPage = lazyPage(() => import('./pages/auth/LoginPage.tsx'))
const ResetPasswordPage = lazyPage(
  () => import('./pages/auth/ResetPasswordPage.tsx'),
)
const SignupPage = lazyPage(() => import('./pages/auth/SignupPage.tsx'))
const DashboardPage = lazyPage(
  () => import('./pages/dashboard/DashboardPage.tsx'),
)
const NotFoundPage = lazyPage(() => import('./pages/NotFoundPage.tsx'))
const NotificationsPage = lazyPage(
  () => import('./pages/notifications/NotificationsPage.tsx'),
)
const PackagePage = lazyPage(() => import('./pages/packages/PackagePage.tsx'))
const DonatePage = lazyPage(() => import('./pages/DonatePage.tsx'))
const PackagesPage = lazyPage(() => import('./pages/packages/PackagesPage.tsx'))
const ForBusinessesPage = lazyPage(
  () => import('./pages/role/ForBusinessesPage.tsx'),
)
const ForOrganizationsPage = lazyPage(
  () => import('./pages/role/ForOrganizationsPage.tsx'),
)
const ForVolunteersPage = lazyPage(
  () => import('./pages/role/ForVolunteersPage.tsx'),
)
const SettingsPage = lazyPage(() => import('./pages/settings/SettingsPage.tsx'))

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/for-businesses" element={<ForBusinessesPage />} />
        <Route path="/for-organizations" element={<ForOrganizationsPage />} />
        <Route path="/for-volunteers" element={<ForVolunteersPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
        <Route path="/donate" element={<DonatePage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/packages" element={<PackagesPage />} />
          <Route path="/packages/:id" element={<PackagePage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}

export default App
