import { type UserFilter, useUsers } from '../../../hooks/useAdmin.ts'
import PagedList from './PagedList.tsx'
import { useListQuery } from './useListQuery.ts'
import UserRow from './UserRow.tsx'

const roleChoices: { value: UserFilter | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'donator', label: 'Donators' },
  { value: 'recipient', label: 'Recipients' },
  { value: 'volunteer', label: 'Volunteers' },
]

function UsersTab() {
  const [query, changeQuery] = useListQuery<UserFilter>()
  const result = useUsers(query)

  return (
    <PagedList
      title="Users"
      one="user"
      many="users"
      searchLabel="Search by name or email"
      filterLabel="Role"
      choices={roleChoices}
      query={query}
      onQuery={changeQuery}
      result={result}
    >
      {result.data?.users.map((user) => (
        <UserRow key={user.id} user={user} />
      ))}
    </PagedList>
  )
}

export default UsersTab
