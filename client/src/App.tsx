import { Route, Routes } from 'react-router'
import Layout from './components/Layout.tsx'
import ComingSoonPage from './pages/ComingSoonPage.tsx'
import ForBusinessesPage from './pages/ForBusinessesPage.tsx'
import ForOrganizationsPage from './pages/ForOrganizationsPage.tsx'
import ForVolunteersPage from './pages/ForVolunteersPage.tsx'
import HomePage from './pages/HomePage.tsx'

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/for-businesses" element={<ForBusinessesPage />} />
        <Route path="/for-organizations" element={<ForOrganizationsPage />} />
        <Route path="/for-volunteers" element={<ForVolunteersPage />} />
        <Route path="*" element={<ComingSoonPage />} />
      </Route>
    </Routes>
  )
}

export default App
