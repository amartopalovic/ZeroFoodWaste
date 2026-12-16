import Button from '../../components/ui/Button.tsx'
import FormSection from '../../components/ui/FormSection.tsx'
import PageSection from '../../components/ui/PageSection.tsx'
import TextField from '../../components/ui/TextField.tsx'
import type { User } from '../../hooks/useAuth.ts'
import { usePostPackages } from '../../hooks/usePackages.ts'
import { useSubmitForm } from '../../hooks/useSubmitForm.ts'
import PackageFields from './PackageFields.tsx'
import { getStartValues, postResolver } from './packageForm.ts'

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
  const { register, control, errors, sectionProps } = useSubmitForm({
    resolver: postResolver,
    defaultValues: getStartValues(user),
    mutation: postPackages,
    getNextValues: () => getStartValues(user),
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
    </FormSection>
  )
}

export default AnnounceSection
