import type { ReactNode } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import LoginCheckPlaceholder from '../../components/layout/LoginCheckPlaceholder.tsx'
import { useCurrentUser } from '../../hooks/useAuth.ts'
import { usePageTitle } from '../../hooks/usePageTitle.ts'
import {
  getReturnAddress,
  withReturnAddress,
} from '../../utils/returnAddress.ts'

type AuthPageProps = {
  // The name in the browser tab
  name: string
  title: string
  // The line below the form that leads to another page
  other?: { question?: string; label: string; to: string }
  children: ReactNode
}

// The shared structure of the login, signup and password reset pages. It sends a logged-in
// user on, to the page they wanted or else to the packages: someone who opens the page while
// logged in, and everyone right after logging in or signing up.
function AuthPage({ name, title, other, children }: AuthPageProps) {
  usePageTitle(name)
  const { user, isPending, error } = useCurrentUser()
  const [searchParams] = useSearchParams()
  const returnAddress = getReturnAddress(searchParams)

  // Not the form yet, so that it does not flash for someone who is logged in.
  if (isPending || error) return <LoginCheckPlaceholder name={name} />
  if (user) return <Navigate to={returnAddress ?? '/packages'} replace />

  return (
    <div className="mx-auto max-w-[512px] px-4 pt-[clamp(40px,5vw,88px)] pb-24">
      <h1 className="mb-8 text-[clamp(36px,4vw,56px)] leading-none font-black text-balance font-stretch-85%">
        {title}
      </h1>
      {children}
      {other && (
        <p className="mt-8 text-[16px] text-ps-100">
          {other.question}{' '}
          <Link
            to={withReturnAddress(other.to, returnAddress)}
            className="font-semibold text-ps-50 underline underline-offset-4 hover:text-ps-200"
          >
            {other.label}
          </Link>
        </p>
      )}
    </div>
  )
}

export default AuthPage
