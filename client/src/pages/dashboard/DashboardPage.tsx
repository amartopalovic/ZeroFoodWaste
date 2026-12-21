import { useCurrentUser } from '../../hooks/useAuth.ts'
import { usePageTitle } from '../../hooks/usePageTitle.ts'
import AdminDashboard from './admin/AdminDashboard.tsx'
import AnnounceSection from './AnnounceSection.tsx'
import CollectedCount from './CollectedCount.tsx'
import DeliveredCount from './DeliveredCount.tsx'
import VolunteerVerification from './VolunteerVerification.tsx'
import YourDeliveriesSection from './YourDeliveriesSection.tsx'
import YourPackagesSection from './YourPackagesSection.tsx'
import YourReservationsSection from './YourReservationsSection.tsx'

function DashboardPage() {
  usePageTitle('Dashboard')
  const { user } = useCurrentUser()

  // ProtectedRoute shows this page only to a logged-in user.
  if (!user) return null

  return (
    <div className="mx-auto max-w-[1280px] px-4 pt-[clamp(40px,5vw,88px)] pb-12">
      <h1 className="mb-10 text-[clamp(36px,4vw,56px)] leading-none font-black font-stretch-85%">
        Dashboard
      </h1>
      {user.role === 'donator' ? (
        <>
          <AnnounceSection user={user} />
          <YourPackagesSection />
        </>
      ) : user.role === 'recipient' ? (
        <>
          <CollectedCount />
          <YourReservationsSection />
        </>
      ) : user.role === 'volunteer' ? (
        <>
          <VolunteerVerification user={user} />
          {user.verification === 'verified' && <DeliveredCount />}
          <YourDeliveriesSection
            isVerified={user.verification === 'verified'}
          />
        </>
      ) : (
        <AdminDashboard />
      )}
    </div>
  )
}

export default DashboardPage
