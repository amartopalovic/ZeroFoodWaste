import { Route, Routes } from 'react-router'
import Layout from './components/layout/Layout.tsx'
import ProtectedRoute from './components/layout/ProtectedRoute.tsx'
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage.tsx'
import LoginPage from './pages/auth/LoginPage.tsx'
import ResetPasswordPage from './pages/auth/ResetPasswordPage.tsx'
import SignupPage from './pages/auth/SignupPage.tsx'
import ComingSoonPage from './pages/ComingSoonPage.tsx'
import DashboardPage from './pages/dashboard/DashboardPage.tsx'
import NotificationsPage from './pages/notifications/NotificationsPage.tsx'
import PackagePage from './pages/packages/PackagePage.tsx'
import PackagesPage from './pages/packages/PackagesPage.tsx'
import ForBusinessesPage from './pages/role/ForBusinessesPage.tsx'
import ForOrganizationsPage from './pages/role/ForOrganizationsPage.tsx'
import ForVolunteersPage from './pages/role/ForVolunteersPage.tsx'
import SettingsPage from './pages/settings/SettingsPage.tsx'
import HomePage from './pages/home/HomePage.tsx'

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
        <Route element={<ProtectedRoute />}>
          <Route path="/packages" element={<PackagesPage />} />
          <Route path="/packages/:id" element={<PackagePage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
        </Route>
        <Route path="*" element={<ComingSoonPage />} />
      </Route>
    </Routes>
  )
}

export default App
