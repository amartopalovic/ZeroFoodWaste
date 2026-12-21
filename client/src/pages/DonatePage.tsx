import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  type Contribution,
  DELIVERY_CREDIT,
  type DonationSummary,
} from '@zfw/shared'
import { useState } from 'react'
import { Link } from 'react-router'
import Button from '../components/ui/Button.tsx'
import FormError from '../components/ui/FormError.tsx'
import { useCurrentUser } from '../hooks/useAuth.ts'
import { autoRefresh, useAvailablePackages } from '../hooks/usePackages.ts'
import { usePageTitle } from '../hooks/usePageTitle.ts'
import { api } from '../utils/api.ts'
import { formatFullDate } from '../utils/packageText.ts'

const km = (amount: number) => (amount / 100).toFixed(2) + ' KM'
const heading = 'text-2xl font-extrabold mb-3'
export default function DonatePage() {
  usePageTitle('Donate')
  const { user, isPending } = useCurrentUser()
  if (isPending)
    return (
      <p role="status" className="p-8">
        Loading Donate…
      </p>
    )
  if (user) return <DonationDashboard />
  return (
    <section className="mx-auto max-w-5xl px-5 py-16">
      <p className="mb-3 font-bold text-ps-300">Donate · Simulation only</p>
      <h1 className="text-5xl font-black font-stretch-85%">Pay it forward</h1>
      <p className="mt-5 text-lg text-ps-100">
        Choose how you’d like to help. No real money changes hands.
      </p>
      <div className="my-9 grid gap-6 md:grid-cols-2">
        <article className="rounded-2xl border border-ps-800 p-7">
          <h2 className={heading}>Sponsor a meal</h2>
          <p className="mb-6 text-ps-100">
            Cover the price of a food package so someone can pick it up for
            free. You’ll hear when it’s collected.
          </p>
          <Button to="/login?returnTo=%2Fdonate">
            Log in to choose a meal
          </Button>
        </article>
        <article className="rounded-2xl border border-ps-800 p-7">
          <h2 className={heading}>Support volunteers</h2>
          <p className="mb-6 text-ps-100">
            Help cover delivery costs through the shared fund. Verified
            volunteers can claim {km(DELIVERY_CREDIT)} per completed delivery.
          </p>
          <Button variant="ghost" to="/login?returnTo=%2Fdonate%23fund">
            Log in to contribute
          </Button>
        </article>
      </div>
      New here?{' '}
      <Link className="text-ps-300 underline" to="/signup?returnTo=%2Fdonate">
        Create an account
      </Link>
    </section>
  )
}
function DonationDashboard() {
  const { user } = useCurrentUser()
  const isAdmin = user?.role === 'admin'
  const cache = useQueryClient()
  const packages = useAvailablePackages()
  const meals = packages.data?.filter((p) => p.priceType === 'symbolic')
  const key = ['donations', user?.id]
  const { data, error } = useQuery({
    queryKey: key,
    queryFn: () => api<DonationSummary>('/donations'),
    ...autoRefresh,
  })
  const [amount, setAmount] = useState('10')
  const [checkout, setCheckout] = useState<{
    order: Contribution
    title: string
  }>()
  const payment = useMutation({
    mutationFn: (order: Contribution | string) =>
      typeof order === 'string'
        ? api('/donations/claims/' + order, { method: 'POST' })
        : api('/donations', { method: 'POST', body: order }),
    onSuccess: () => setCheckout(undefined),
    onSettled: async () => {
      await Promise.all([
        cache.invalidateQueries({ queryKey: key }),
        cache.invalidateQueries({ queryKey: ['packages'], type: 'active' }),
      ])
    },
    networkMode: 'always',
  })
  const total =
    data?.receipts.reduce(
      (sum, r) => (r.status === 'Refunded' ? sum : sum + r.amount),
      0,
    ) ?? 0
  return (
    <div className="mx-auto max-w-[1200px] px-4 py-12">
      <p className="mb-3 font-bold text-ps-300">Donate · Simulation only</p>
      <h1 className="text-5xl font-black font-stretch-85%">Pay it forward</h1>
      <p className="mt-4 mb-10 max-w-2xl text-lg text-ps-100">
        Make a package free for someone or help cover delivery costs. No real
        money changes hands. Your name stays private.
      </p>
      <div className="grid items-start gap-10 lg:grid-cols-[1.6fr_1fr]">
        {/* The admin cannot sponsor a package (27). */}
        {!isAdmin && (
          <section>
            <h2 className={heading}>Sponsor a meal</h2>
            <p className="mb-4 text-ps-200">
              Choose an available package. If it expires or is cancelled before
              pickup, your simulated payment is refunded.
            </p>
            {packages.isPending && 'Loading meals…'}
            <FormError message={packages.error?.message} />
            {meals?.length === 0 && (
              <p className="border-y border-ps-800 py-6">
                No paid packages available right now.
              </p>
            )}
            {meals?.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-4 border-t border-ps-800 py-5"
              >
                <div>
                  <h3 className="text-xl font-bold">{p.title}</h3>
                  <p className="text-ps-200">
                    {p.businessName} · Pickup by {formatFullDate(p.pickupUntil)}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  disabled={payment.isPending}
                  onClick={() => {
                    payment.reset()
                    setCheckout({
                      title: p.title + ' · ' + p.businessName,
                      order: {
                        kind: 'meal',
                        packageId: p.id,
                        amount: Math.round(p.price * 100),
                      },
                    })
                  }}
                >
                  Sponsor · {p.price.toFixed(2)} KM
                </Button>
              </div>
            ))}
          </section>
        )}
        <section
          id="fund"
          className="rounded-2xl border border-ps-800 bg-ps-900/30 p-6"
        >
          <h2 className={heading}>Support volunteers</h2>
          <p className="text-ps-100">
            Verified volunteers can claim {km(DELIVERY_CREDIT)} per completed
            delivery from the shared fund.
          </p>
          <div className="my-5 flex gap-2">
            {['5', '10', '20'].map((v) => (
              <Button
                key={v}
                size="small"
                variant={amount === v ? 'primary' : 'ghost'}
                aria-pressed={amount === v}
                onClick={() => setAmount(v)}
              >
                {v} KM
              </Button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              payment.reset()
              setCheckout({
                title: 'Volunteer fund',
                order: { kind: 'fund', amount: Number(amount) * 100 },
              })
            }}
          >
            <label>
              Amount in KM
              <input
                className="my-3 block w-full rounded-lg border border-ps-700 bg-ps-950 p-3"
                type="number"
                required
                min="1"
                max="1000"
                step="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </label>
            <Button type="submit" disabled={payment.isPending}>
              Contribute
            </Button>
          </form>
          {data && (
            <p className="mt-5 text-ps-200">
              Fund balance · {km(data.available)}
            </p>
          )}
          {data && user?.verification === 'verified' && (
            <div className="mt-4 border-t border-ps-800 pt-4">
              <p className="mb-3">
                Your credits · {km(data.credits)} · {data.eligible.length}{' '}
                unclaimed
              </p>
              <Button
                variant="ghost"
                disabled={
                  payment.isPending ||
                  !data.eligible.length ||
                  data.available < DELIVERY_CREDIT
                }
                onClick={() => payment.mutate(data.eligible[0])}
              >
                Claim {km(DELIVERY_CREDIT)}
              </Button>
            </div>
          )}
        </section>
      </div>
      {checkout && (
        <dialog
          ref={(element) => {
            if (element && !element.open) element.showModal()
          }}
          onCancel={(e) => {
            if (payment.isPending) e.preventDefault()
            else setCheckout(undefined)
          }}
          className="m-auto w-[min(92vw,440px)] rounded-2xl border border-ps-700 bg-ps-950 p-7 text-ps-50 backdrop:bg-ps-950/75"
          aria-label="Review donation"
        >
          <h2 className={heading}>{checkout.title}</h2>
          <p className="mb-6">
            Simulated payment of <strong>{km(checkout.order.amount)}</strong>.
            No money will be charged.
          </p>
          <FormError message={payment.error?.message} />
          <div className="flex flex-wrap gap-3">
            <Button
              disabled={payment.isPending}
              onClick={() => payment.mutate(checkout.order)}
            >
              Confirm simulation
            </Button>
            <Button
              variant="ghost"
              disabled={payment.isPending}
              onClick={() => {
                payment.reset()
                setCheckout(undefined)
              }}
            >
              Cancel
            </Button>
          </div>
        </dialog>
      )}
      <section className="mt-10 border-t border-ps-800 pt-8">
        <h2 className={heading}>
          {isAdmin ? 'All contributions' : 'Your impact'} · {km(total)}
        </h2>
        <FormError
          message={
            error?.message ?? (!checkout ? payment.error?.message : undefined)
          }
        />
        <p role="status" className="text-ps-300">
          {payment.isSuccess ? 'Simulation completed.' : ''}
        </p>
        {data && (
          <p className="mb-4 text-ps-200">
            {data.receipts.filter((r) => r.status === 'Collected').length}{' '}
            sponsored packages collected
          </p>
        )}
        {data?.receipts.map((r) => (
          <div
            key={r.id}
            className="flex flex-wrap justify-between gap-3 border-t border-ps-900 py-4"
          >
            <span>
              {r.title} · {formatFullDate(r.date)}
            </span>
            <strong>
              {r.status} · {km(r.amount)}
            </strong>
          </div>
        ))}
      </section>
    </div>
  )
}
