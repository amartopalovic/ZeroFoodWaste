import { useEffect } from 'react'
import { Outlet, useLocation, useNavigationType } from 'react-router'
import Footer from './Footer.tsx'
import Navbar from './Navbar.tsx'

function Layout() {
  const location = useLocation()
  const navigationType = useNavigationType()

  // React Router does not scroll to the section named in the address (/#how).
  // location is a new object on every click, so clicking the same link again works.
  // Opening the address directly or going back (POP) jumps there without animation.
  useEffect(() => {
    if (!location.hash) return
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches
    const isSmooth = navigationType !== 'POP' && !reducedMotion
    document
      .getElementById(location.hash.slice(1))
      ?.scrollIntoView({ behavior: isSmooth ? 'smooth' : 'auto' })
  }, [location, navigationType])

  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar />
      <main className="grow">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}

export default Layout
