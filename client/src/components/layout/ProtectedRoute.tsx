import { Navigate, Outlet, useLocation } from 'react-router'
import { useCurrentUser } from '../../hooks/useAuth.ts'
import { withReturnAddress } from '../../utils/returnAddress.ts'
import LoginCheckPlaceholder from './LoginCheckPlaceholder.tsx'

// Shows the pages inside it only to a logged-in user. Anyone else goes to the login page,
// which leads back here afterwards. While the login check runs, or when it has failed, the
// user stays on this address.
function ProtectedRoute() {
  const { user, isPending, error } = useCurrentUser()
  const { pathname, search, hash } = useLocation()

  if (isPending || error) return <LoginCheckPlaceholder />
  if (!user) {
    const address = pathname + search + hash
    return <Navigate to={withReturnAddress('/login', address)} replace />
  }
  return <Outlet />
}

export default ProtectedRoute
