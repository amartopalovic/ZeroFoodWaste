import { Route, Routes } from 'react-router'
import Layout from './components/Layout.tsx'
import ComingSoonPage from './pages/ComingSoonPage.tsx'
import HomePage from './pages/HomePage.tsx'

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="*" element={<ComingSoonPage />} />
      </Route>
    </Routes>
  )
}

export default App
