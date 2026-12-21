import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { AdminUser } from '../../../hooks/useAdmin.ts'
import Button from '../../../components/ui/Button.tsx'
import FormError from '../../../components/ui/FormError.tsx'
import { api } from '../../../utils/api.ts'

export default function VerificationReview({ user }: { user: AdminUser }) {
  const cache = useQueryClient()
  const status = user.verification ?? 'unverified'
  const review = useMutation({
    mutationFn: (action: 'approve' | 'reject' | 'suspend' | 'reopen') =>
      api('/admin/users/' + user.id + '/verification', {
        method: 'PATCH',
        body: { action, checkedName: user.name },
      }),
    onSettled: () => cache.invalidateQueries({ queryKey: ['admin', 'users'] }),
    networkMode: 'always',
  })
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <span className="font-bold text-ps-300">
        Verification · <span className="capitalize">{status}</span>
      </span>
      {status === 'pending' && !user.blocked && (
        <>
          <Button
            size="small"
            disabled={review.isPending}
            onClick={() => {
              if (
                window.confirm(
                  'Have you checked the photo ID of ' +
                    user.name +
                    ' in person and confirmed their account ' +
                    user.email +
                    '?',
                )
              )
                review.mutate('approve')
            }}
          >
            Approve
          </Button>
          <Button
            size="small"
            variant="ghost"
            disabled={review.isPending}
            onClick={() => review.mutate('reject')}
          >
            Reject
          </Button>
        </>
      )}
      {status === 'verified' && (
        <Button
          size="small"
          variant="danger"
          disabled={review.isPending}
          onClick={() => {
            if (
              window.confirm(
                'Suspend ' +
                  user.name +
                  '? Uncollected deliveries will reopen. If already collected, coordinate the handover before restoring access.',
              )
            )
              review.mutate('suspend')
          }}
        >
          Suspend delivery access
        </Button>
      )}
      {status === 'suspended' && (
        <Button
          size="small"
          variant="ghost"
          disabled={review.isPending}
          onClick={() => review.mutate('reopen')}
        >
          Reopen review
        </Button>
      )}
      {review.error && <FormError message={review.error.message} />}
    </div>
  )
}
