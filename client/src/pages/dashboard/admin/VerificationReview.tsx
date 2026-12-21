import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { VerificationReviewData } from '@zfw/shared'
import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import Button from '../../../components/ui/Button.tsx'
import CancelQuestion from '../../../components/ui/CancelQuestion.tsx'
import FormError from '../../../components/ui/FormError.tsx'
import type { AdminUser } from '../../../hooks/useAdmin.ts'
import { api } from '../../../utils/api.ts'

type Action = VerificationReviewData['action']

// The two decisions that are asked first, in the place of their buttons
type Question = 'approve' | 'suspend'

export default function VerificationReview({ user }: { user: AdminUser }) {
  const cache = useQueryClient()
  const status = user.verification ?? 'unverified'
  const [asking, setAsking] = useState<Question>()
  const buttons = useRef<HTMLDivElement>(null)
  const approveButton = useRef<HTMLButtonElement>(null)
  const suspendButton = useRef<HTMLButtonElement>(null)
  const review = useMutation({
    mutationFn: (action: Action) =>
      api('/admin/users/' + user.id + '/verification', {
        method: 'PATCH',
        body: { action, checkedName: user.name },
      }),
    onSettled: () => cache.invalidateQueries({ queryKey: ['admin', 'users'] }),
    networkMode: 'always',
  })

  // "Yes" takes the question off the page. The keyboard then goes to the button that the new
  // status shows: Suspend after an approval, Reopen review after a suspension. After a
  // refusal the question is still there and takes the keyboard back by itself.
  const hasActed = useRef(false)
  useEffect(() => {
    if (review.isPending || !hasActed.current) return
    if (document.activeElement === document.body) {
      buttons.current
        ?.querySelector<HTMLElement>('button')
        ?.focus({ preventScroll: true })
    }
    hasActed.current = false
  }, [review.isPending, status])

  const answerYes = (action: Action) => {
    hasActed.current = true
    review.mutate(action, {
      // The question goes once the list shows the new status.
      onSuccess: () => setAsking(undefined),
    })
  }

  // Closing the question puts the keyboard back on the button that opened it.
  const keep = () => {
    const button =
      asking === 'approve' ? approveButton.current : suspendButton.current
    flushSync(() => setAsking(undefined))
    review.reset()
    button?.focus({ preventScroll: true })
  }

  // The question only stays while the status it is about does.
  const question =
    asking === 'approve' && status === 'pending' && !user.blocked
      ? {
          text: `Have you checked the photo ID of ${user.name} in person and confirmed their account ${user.email}?`,
          label: `Approve ${user.name}`,
          confirmText: 'Yes, approve',
          keepText: 'Not yet',
          isHarmless: true,
          action: 'approve' as const,
        }
      : asking === 'suspend' && status === 'verified'
        ? {
            text: `Suspend ${user.name}? Deliveries they have not collected yet will be open again. A package they already collected can still be delivered.`,
            label: `Suspend ${user.name}`,
            confirmText: 'Yes, suspend',
            keepText: 'Keep',
            isHarmless: false,
            action: 'suspend' as const,
          }
        : undefined

  return (
    <div ref={buttons} className="mt-4 flex flex-wrap items-center gap-3">
      <span className="font-bold text-ps-300">
        Verification · <span className="capitalize">{status}</span>
      </span>
      {question ? (
        <CancelQuestion
          question={question.text}
          label={question.label}
          confirmText={question.confirmText}
          keepText={question.keepText}
          isHarmless={question.isHarmless}
          isPending={review.isPending}
          onConfirm={() => answerYes(question.action)}
          onKeep={keep}
        />
      ) : (
        <>
          {status === 'pending' && !user.blocked && (
            <>
              <Button
                ref={approveButton}
                size="small"
                disabled={review.isPending}
                onClick={() => {
                  review.reset()
                  setAsking('approve')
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
              ref={suspendButton}
              size="small"
              variant="danger"
              disabled={review.isPending}
              onClick={() => {
                review.reset()
                setAsking('suspend')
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
        </>
      )}
      {review.error && <FormError message={review.error.message} />}
    </div>
  )
}
