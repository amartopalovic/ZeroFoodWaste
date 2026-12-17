import { useLayoutEffect } from 'react'
import { Outlet, useLocation, useNavigationType } from 'react-router'
import { useSaveScrollPosition } from '../../hooks/useScrollPosition.ts'
import Footer from './Footer.tsx'
import Navbar from './Navbar.tsx'

function Layout() {
  const location = useLocation()
  const navigationType = useNavigationType()
  useSaveScrollPosition(location.key)

  // React Router does not handle scrolling. After a click, a page opens at the top, or at
  // the section named in the address (/#how). location is a new object on every click, so
  // clicking the same link again works. When the address is opened directly or with
  // back/forward (POP), a section is shown without animation and the browser restores
  // the position on any other page.
  useLayoutEffect(() => {
    if (!location.hash) {
      if (navigationType !== 'POP') window.scrollTo(0, 0)
      return
    }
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
      {/* Inside its edges, so that the header does not cover the focus ring */}
      <main className="grow -outline-offset-2">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}

export default Layout
