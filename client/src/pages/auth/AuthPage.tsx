import type { ReactNode } from 'react'
import { Link, Navigate } from 'react-router'
import { useCurrentUser } from '../../hooks/useAuth.ts'
import { usePageTitle } from '../../hooks/usePageTitle.ts'

type AuthPageProps = {
  // The name in the browser tab
  name: string
  title: string
  // The line below the form that leads to the other page
  other: { question: string; label: string; to: string }
  children: ReactNode
}

// The shared structure of the login and signup pages. It sends a logged-in user to the
// packages: someone who opens the page, and everyone right after logging in or signing up.
function AuthPage({ name, title, other, children }: AuthPageProps) {
  usePageTitle(name)
  const { data: user, isPending } = useCurrentUser()

  // Nothing yet, so that the form does not flash for someone who is logged in.
  if (isPending) return null
  if (user) return <Navigate to="/packages" replace />

  return (
    <div className="mx-auto max-w-[512px] px-4 pt-[clamp(40px,5vw,88px)] pb-24">
      <h1 className="mb-8 text-[clamp(36px,4vw,56px)] leading-none font-black text-balance font-stretch-85%">
        {title}
      </h1>
      {children}
      <p className="mt-8 text-[16px] text-ps-100">
        {other.question}{' '}
        <Link
          to={other.to}
          className="font-semibold text-ps-50 underline underline-offset-4 hover:text-ps-200"
        >
          {other.label}
        </Link>
      </p>
    </div>
  )
}

export default AuthPage
