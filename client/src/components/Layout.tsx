import { Outlet } from 'react-router'
import Navbar from './Navbar.tsx'

function Layout() {
  return (
    <>
      <Navbar />
      <main>
        <Outlet />
      </main>
    </>
  )
}

export default Layout
