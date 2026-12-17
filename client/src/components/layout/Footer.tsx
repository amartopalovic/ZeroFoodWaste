import { Link } from 'react-router'
import { useCurrentUser } from '../../hooks/useAuth.ts'
import Logo from '../ui/Logo.tsx'

const links = [
  { label: 'How it works', to: '/#how' },
  { label: 'For businesses', to: '/for-businesses' },
  { label: 'For organizations', to: '/for-organizations' },
  { label: 'For volunteers', to: '/for-volunteers' },
]

const loginLink = { label: 'Log in', to: '/login' }

function Footer() {
  const { user, isPending, error } = useCurrentUser()
  // Not after a failed check either, when it is not known whether someone is logged in
  const isLoggedOut = !isPending && !error && !user
  const visibleLinks = isLoggedOut ? [...links, loginLink] : links

  return (
    <footer className="border-t border-ps-900 bg-ps-950 leading-[normal]">
      <div className="mx-auto max-w-[1280px] px-4 py-10">
        <div className="flex flex-wrap items-center justify-between gap-x-7 gap-y-6 max-desktop:flex-col max-desktop:items-start">
          <Logo />
          <nav
            aria-label="Footer"
            className="flex flex-wrap gap-x-7 gap-y-4 text-[15px] font-medium max-desktop:flex-col"
          >
            {visibleLinks.map(({ label, to }) => (
              <Link key={to} to={to} className="hover:text-ps-200">
                {label}
              </Link>
            ))}
          </nav>
        </div>
        <p className="mt-8 text-[14px] text-ps-200">
          © {new Date().getFullYear()} Zero Food Waste
        </p>
      </div>
    </footer>
  )
}

export default Footer
