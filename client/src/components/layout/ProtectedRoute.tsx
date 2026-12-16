import { Navigate, Outlet, useLocation } from 'react-router'
import { useCurrentUser } from '../../hooks/useAuth.ts'
import { withReturnAddress } from '../../utils/returnAddress.ts'

// Shows the pages inside it only to a logged-in user. Anyone else goes to the login page,
// which leads back here afterwards.
function ProtectedRoute() {
  const { user, isPending } = useCurrentUser()
  const { pathname, search, hash } = useLocation()

  if (isPending) return null
  if (!user) {
    const address = pathname + search + hash
    return <Navigate to={withReturnAddress('/login', address)} replace />
  }
  return <Outlet />
}

export default ProtectedRoute
