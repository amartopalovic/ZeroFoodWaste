import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { MealTemplate } from '@zfw/shared'
import Button from '../../components/ui/Button.tsx'
import FormError from '../../components/ui/FormError.tsx'
import FormSection from '../../components/ui/FormSection.tsx'
import PageSection from '../../components/ui/PageSection.tsx'
import TextField from '../../components/ui/TextField.tsx'
import type { User } from '../../hooks/useAuth.ts'
import { usePostPackages } from '../../hooks/usePackages.ts'
import { useSubmitForm } from '../../hooks/useSubmitForm.ts'
import { api } from '../../utils/api.ts'
import PackageFields from './PackageFields.tsx'
import { getStartValues, getTime, postResolver } from './packageForm.ts'

// A saved template, as the server sends it
type SavedTemplate = MealTemplate & { id: string }

const TITLE = 'Announce a package'

function AnnounceSection({ user }: { user: User }) {
  if (user.pickupPin) return <AnnounceForm user={user} />

  return (
    <PageSection title={TITLE}>
      <p className="mb-6 text-[18px] leading-normal text-ps-100">
        Set your pickup location in Settings before posting a package.
      </p>
      <Button to="/settings">Open Settings</Button>
    </PageSection>
  )
}

function AnnounceForm({ user }: { user: User }) {
  const postPackages = usePostPackages()
  const { handleSubmit, reset, register, control, errors, sectionProps } =
    useSubmitForm({
      resolver: postResolver,
      defaultValues: getStartValues(user),
      mutation: postPackages,
      getNextValues: () => getStartValues(user),
    })
  const cache = useQueryClient()
  const key = ['templates', user.id]
  const templates = useQuery({
    queryKey: key,
    queryFn: async () =>
      (await api<{ templates: SavedTemplate[] }>('/templates')).templates,
  })
  const change = useMutation({
    mutationFn: (value: MealTemplate | string) =>
      typeof value === 'string'
        ? api('/templates/' + value, { method: 'DELETE' })
        : api('/templates', { method: 'POST', body: value }),
    onSuccess: () => cache.invalidateQueries({ queryKey: key }),
    networkMode: 'always',
  })
  const save = handleSubmit((data) => {
    if (
      templates.data?.some((t) => t.title === data.title) &&
      !window.confirm('Replace the saved template for ' + data.title + '?')
    )
      return
    change.mutate({
      ...data,
      pickupUntil: getTime(data.pickupUntil.toISOString()),
    })
  })
  const postedCount = postPackages.data?.length ?? 0

  return (
    <FormSection
      title={TITLE}
      button="Announce"
      successMessage={
        postedCount === 1 ? 'Announced.' : `Announced ${postedCount} packages.`
      }
      {...sectionProps}
    >
      <div className="rounded-xl border border-ps-800 p-4">
        <h3 className="mb-2 text-xl font-bold">Meal templates</h3>
        <p className="text-ps-200">
          Load a saved meal, adjust the details and announce when ready.
        </p>
        {templates.data?.map((t) => (
          <div
            key={t.id}
            className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-ps-800 pt-3"
          >
            <button
              type="button"
              disabled={sectionProps.isPending}
              className="text-left font-bold text-ps-300 hover:underline"
              onClick={() => {
                reset({
                  title: t.title,
                  description: t.description ?? '',
                  category: t.category,
                  priceType: t.priceType,
                  price: t.priceType === 'free' ? '' : t.price.toFixed(2),
                  count: String(t.count),
                  pickupUntil: t.pickupUntil,
                })
                postPackages.reset()
                change.reset()
              }}
            >
              Use {t.title} · ×{t.count}
            </button>
            <Button
              size="small"
              variant="ghost"
              disabled={change.isPending}
              onClick={() => {
                if (window.confirm('Delete the template for ' + t.title + '?'))
                  change.mutate(t.id)
              }}
            >
              Delete
            </Button>
          </div>
        ))}
        <FormError message={templates.error?.message} />
      </div>
      <PackageFields register={register} control={control} errors={errors} />
      <TextField
        {...register('count')}
        label="How many"
        hint="Up to 20 identical packages"
        type="number"
        min={1}
        max={20}
        error={errors.count?.message}
      />
      <div>
        <Button
          variant="ghost"
          disabled={
            sectionProps.isPending || change.isPending || !templates.data
          }
          onClick={() => void save()}
        >
          Save as template
        </Button>
        <p className="mt-2 text-ps-200" role="status">
          {change.isSuccess
            ? typeof change.variables === 'string'
              ? 'Template deleted.'
              : 'Template saved. No package was posted.'
            : 'Templates use the meal title as their name.'}
        </p>
        <FormError message={change.error?.message} />
      </div>
    </FormSection>
  )
}

export default AnnounceSection
