import { useState } from 'react'
import ChoiceButtons from '../../../components/ui/ChoiceButtons.tsx'
import LoadError from '../../../components/ui/LoadError.tsx'
import { type UserQuery, useUsers } from '../../../hooks/useAdmin.ts'
import Paging from './Paging.tsx'
import SearchField from './SearchField.tsx'
import UserRow from './UserRow.tsx'

const roleChoices: { value: UserQuery['role']; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'donator', label: 'Donators' },
  { value: 'recipient', label: 'Recipients' },
  { value: 'volunteer', label: 'Volunteers' },
]

function UsersTab() {
  const [query, setQuery] = useState<UserQuery>({
    search: '',
    role: 'all',
    page: 1,
  })
  const { data, error, isFetching, refetch } = useUsers(query)

  let message = ''
  if (!data) {
    if (!error) message = 'Loading users…'
  } else if (data.total === 0) {
    message = 'No users match.'
  }

  return (
    <div className="pt-4">
      <h2 className="sr-only">Users</h2>
      <div className="mb-6 grid gap-5">
        <SearchField
          label="Search by name or email"
          onSearch={(search) =>
            setQuery((old) =>
              old.search === search ? old : { ...old, search, page: 1 },
            )
          }
        />
        <ChoiceButtons
          label="Role"
          choices={roleChoices}
          chosen={query.role}
          onChoose={(role) => setQuery((old) => ({ ...old, role, page: 1 }))}
        />
      </div>

      {error && (
        <LoadError
          message={error.message}
          isRetrying={isFetching}
          onRetry={() => refetch()}
        />
      )}
      {/* Always on the page, so that screen readers announce the text when it appears. */}
      <p role="status" className="text-[18px] text-ps-100">
        {message}
      </p>
      <ul>
        {data?.users.map((user) => (
          <UserRow key={user.id} user={user} />
        ))}
      </ul>
      {data && data.total > 0 && (
        <Paging
          pages={data}
          one="user"
          many="users"
          onChoose={(page) => setQuery((old) => ({ ...old, page }))}
        />
      )}
    </div>
  )
}

export default UsersTab
