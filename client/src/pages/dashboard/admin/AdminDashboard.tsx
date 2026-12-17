import { useSearchParams } from 'react-router'
import Tabs from '../Tabs.tsx'
import StatisticsTab from './StatisticsTab.tsx'
import UsersTab from './UsersTab.tsx'

// The chosen tab is part of the address, such as /dashboard?tab=users. The first one needs
// no name there.
const PARAM = 'tab'
const tabs = ['Statistics', 'Users', 'Packages']
const tabNames = tabs.map((tab) => tab.toLowerCase())

function AdminDashboard() {
  const [searchParams, setSearchParams] = useSearchParams()
  const chosen = Math.max(0, tabNames.indexOf(searchParams.get(PARAM) ?? ''))

  return (
    <div className="pb-12">
      <Tabs
        label="Admin"
        tabs={tabs}
        chosen={chosen}
        onChoose={(index) => {
          // Otherwise "Back" would have to be pressed twice.
          if (index === chosen) return
          setSearchParams(index === 0 ? {} : { [PARAM]: tabNames[index] ?? '' })
        }}
      >
        {chosen === 0 ? (
          <StatisticsTab />
        ) : chosen === 1 ? (
          <UsersTab />
        ) : (
          <p className="pt-4 text-[18px] text-ps-100">
            This part is coming soon.
          </p>
        )}
      </Tabs>
    </div>
  )
}

export default AdminDashboard
