import { Route, Routes } from 'react-router'
import Layout from './components/layout/Layout.tsx'
import LoginPage from './pages/auth/LoginPage.tsx'
import SignupPage from './pages/auth/SignupPage.tsx'
import ComingSoonPage from './pages/ComingSoonPage.tsx'
import ForBusinessesPage from './pages/role/ForBusinessesPage.tsx'
import ForOrganizationsPage from './pages/role/ForOrganizationsPage.tsx'
import ForVolunteersPage from './pages/role/ForVolunteersPage.tsx'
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
        <Route path="*" element={<ComingSoonPage />} />
      </Route>
    </Routes>
  )
}

export default App
