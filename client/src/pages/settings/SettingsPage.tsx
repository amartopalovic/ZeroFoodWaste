import { useCurrentUser } from '../../hooks/useAuth.ts'
import { usePageTitle } from '../../hooks/usePageTitle.ts'
import BusinessSection from './BusinessSection.tsx'
import DeleteAccountSection from './DeleteAccountSection.tsx'
import DeliverySection from './DeliverySection.tsx'
import NotificationsSection from './NotificationsSection.tsx'
import PasswordSection from './PasswordSection.tsx'
import ProfileSection from './ProfileSection.tsx'

function SettingsPage() {
  usePageTitle('Settings')
  const { user } = useCurrentUser()

  // ProtectedRoute shows this page only to a logged-in user.
  if (!user) return null

  return (
    <div className="mx-auto max-w-[640px] px-4 pt-[clamp(40px,5vw,88px)] pb-12">
      <h1 className="mb-10 text-[clamp(36px,4vw,56px)] leading-none font-black font-stretch-85%">
        Settings
      </h1>
      <ProfileSection user={user} />
      {user.role === 'donator' && <BusinessSection user={user} />}
      {user.role === 'recipient' && <DeliverySection user={user} />}
      {user.role !== 'admin' && <NotificationsSection user={user} />}
      <PasswordSection />
      {user.role !== 'admin' && <DeleteAccountSection />}
    </div>
  )
}

export default SettingsPage
