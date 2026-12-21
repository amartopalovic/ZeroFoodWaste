import { useMutation } from '@tanstack/react-query'
import Button from '../../components/ui/Button.tsx'
import FormError from '../../components/ui/FormError.tsx'
import {
  type User,
  type UserAnswer,
  useUpdateCurrentUser,
} from '../../hooks/useAuth.ts'
import { api } from '../../utils/api.ts'

const instructions = {
  unverified:
    'Check that your account name matches your photo ID. Request a review, then show your ID to an administrator in person.',
  pending:
    'Your request is with the administrator. Show your photo ID in person to complete the review.',
  verified: 'You can now view and accept delivery requests.',
  rejected:
    'Check your name in Settings and contact the administrator before requesting another review.',
  suspended:
    'Delivery access is paused. Contact the administrator to discuss your account.',
}

export default function VolunteerVerification({ user }: { user: User }) {
  const status = user.verification ?? 'unverified'
  const update = useUpdateCurrentUser()
  const request = useMutation({
    mutationFn: async () =>
      (await api<UserAnswer>('/users/me/verification', { method: 'POST' }))
        .user,
    onSuccess: update,
    networkMode: 'always',
  })
  return (
    <section className="mb-10 border-l-4 border-ps-500 pl-5">
      <h2 className="text-2xl font-bold">
        Volunteer verification{' '}
        <span className="text-ps-300 capitalize" role="status">
          {status}
        </span>
      </h2>
      <p className="my-3 max-w-2xl text-ps-100">{instructions[status]}</p>
      {(status === 'unverified' || status === 'rejected') && (
        <>
          <p className="mb-4">
            Request a review as <strong>{user.name}</strong> ({user.email}). No
            ID upload is needed.
          </p>
          <Button disabled={request.isPending} onClick={() => request.mutate()}>
            {request.isPending ? 'Submitting…' : 'Request verification'}
          </Button>
          {request.error && <FormError message={request.error.message} />}
        </>
      )}
    </section>
  )
}
