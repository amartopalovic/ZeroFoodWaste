import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { MealTemplate } from '@zfw/shared'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import Button from '../../components/ui/Button.tsx'
import CancelQuestion from '../../components/ui/CancelQuestion.tsx'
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
  // A template that would replace a saved one with the same title waits for an answer.
  const [replacing, setReplacing] = useState<MealTemplate>()
  const saveButton = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const save = handleSubmit((data) => {
    const template = {
      ...data,
      pickupUntil: getTime(data.pickupUntil.toISOString()),
    }
    if (templates.data?.some((t) => t.title === data.title)) {
      change.reset()
      setReplacing(template)
    } else {
      change.mutate(template)
    }
  })
  const postedCount = postPackages.data?.length ?? 0

  // "Yes, replace" takes the question off the page, and the keyboard goes back to the button
  // that asked it. After a refusal the question is still there and takes the keyboard back by
  // itself.
  const hasReplaced = useRef(false)
  useEffect(() => {
    if (change.isPending || !hasReplaced.current) return
    if (document.activeElement === document.body) {
      saveButton.current?.focus({ preventScroll: true })
    }
    hasReplaced.current = false
  }, [change.isPending])

  const keepTemplate = () => {
    flushSync(() => setReplacing(undefined))
    change.reset()
    saveButton.current?.focus({ preventScroll: true })
  }

  // After a deleted template, the keyboard goes to the next button of the list, or to the
  // button that saves one.
  const leaveDeleted = () => {
    const next =
      list.current?.querySelector<HTMLElement>('button') ?? saveButton.current
    next?.focus({ preventScroll: true })
  }

  return (
    <FormSection
      title={TITLE}
      button="Announce"
      successMessage={
        postedCount === 1 ? 'Announced.' : `Announced ${postedCount} packages.`
      }
      {...sectionProps}
    >
      <div ref={list} className="rounded-xl border border-ps-800 p-4">
        <h3 className="mb-2 text-xl font-bold">Meal templates</h3>
        <p className="text-ps-200">
          Load a saved meal, adjust the details and announce when ready.
        </p>
        {templates.data?.map((t) => (
          <TemplateRow
            key={t.id}
            template={t}
            isUseDisabled={sectionProps.isPending}
            isPending={change.isPending}
            onUse={() => {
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
            onAsk={() => change.reset()}
            onDelete={() => change.mutate(t.id)}
            onKeep={() => change.reset()}
            onLeave={leaveDeleted}
          />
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
        {replacing ? (
          <CancelQuestion
            question={`Replace the saved template for ${replacing.title}?`}
            label={`Replace the template for ${replacing.title}`}
            confirmText="Yes, replace"
            isPending={change.isPending}
            onConfirm={() => {
              hasReplaced.current = true
              change.mutate(replacing, {
                onSuccess: () => setReplacing(undefined),
              })
            }}
            onKeep={keepTemplate}
          />
        ) : (
          <Button
            ref={saveButton}
            variant="ghost"
            disabled={
              sectionProps.isPending || change.isPending || !templates.data
            }
            onClick={() => void save()}
          >
            Save as template
          </Button>
        )}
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

type TemplateRowProps = {
  template: SavedTemplate
  isUseDisabled: boolean
  // While a template is saved or deleted
  isPending: boolean
  onUse: () => void
  onAsk: () => void
  onDelete: () => void
  onKeep: () => void
  // Called when the deleted row leaves the list while the keyboard is in it
  onLeave: () => void
}

// One saved template, with the question before it is deleted
function TemplateRow({
  template,
  isUseDisabled,
  isPending,
  onUse,
  onAsk,
  onDelete,
  onKeep,
  onLeave,
}: TemplateRowProps) {
  const [isAsking, setIsAsking] = useState(false)
  const deleteButton = useRef<HTMLButtonElement>(null)

  // "Yes, delete" takes the whole row off the page. After a refusal the question is still
  // there and takes the keyboard back by itself.
  const hasDeleted = useRef(false)
  const leave = useEffectEvent(() => {
    if (hasDeleted.current && document.activeElement === document.body) {
      onLeave()
    }
  })
  useEffect(() => () => leave(), [])

  const keep = () => {
    hasDeleted.current = false
    flushSync(() => setIsAsking(false))
    onKeep()
    deleteButton.current?.focus({ preventScroll: true })
  }

  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-ps-800 pt-3">
      <button
        type="button"
        disabled={isUseDisabled}
        className="text-left font-bold text-ps-300 hover:underline"
        onClick={onUse}
      >
        Use {template.title} · ×{template.count}
      </button>
      {isAsking ? (
        <CancelQuestion
          question={`Delete the template for ${template.title}?`}
          label={`Delete the template for ${template.title}`}
          confirmText="Yes, delete"
          isPending={isPending}
          onConfirm={() => {
            hasDeleted.current = true
            onDelete()
          }}
          onKeep={keep}
        />
      ) : (
        <Button
          ref={deleteButton}
          size="small"
          variant="ghost"
          disabled={isPending}
          onClick={() => {
            onAsk()
            setIsAsking(true)
          }}
        >
          Delete
        </Button>
      )}
    </div>
  )
}

export default AnnounceSection
