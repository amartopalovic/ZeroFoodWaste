import { useState } from 'react'
import Button from '../../components/ui/Button.tsx'
import FormError from '../../components/ui/FormError.tsx'
import { useKeepFocus } from '../../hooks/useKeepFocus.ts'
import { type Package, useEditPackage } from '../../hooks/usePackages.ts'
import { useSubmitForm } from '../../hooks/useSubmitForm.ts'
import { useRowError } from './listError.ts'
import PackageFields from './PackageFields.tsx'
import {
  createChangesResolver,
  editResolver,
  getEditValues,
} from './packageForm.ts'

type EditPackageFormProps = {
  item: Package
  onClose: () => void
  // For the admin, who edits packages in any status: sends only the fields that were changed,
  // so that a deadline that has passed can stay as it is.
  onlyChanges?: boolean
}

function EditPackageForm({
  item,
  onClose,
  onlyChanges = false,
}: EditPackageFormProps) {
  // What the form started from. The package itself can change while the form is open.
  const [saved, setSaved] = useState(item)
  const editPackage = useEditPackage(item)
  const { register, control, errors, sectionProps } = useSubmitForm({
    resolver: onlyChanges ? createChangesResolver(saved) : editResolver,
    defaultValues: getEditValues(item),
    mutation: editPackage,
    getNextValues: (next) => {
      setSaved(next)
      return getEditValues(next)
    },
  })
  const { onSubmit, isPending, isSaved } = sectionProps
  const errorMessage = useRowError(sectionProps.errorMessage, editPackage.reset)
  useKeepFocus(onlyChanges && isPending)

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      aria-label={`Edit ${item.title}`}
      className="mt-6 grid max-w-[608px] gap-6"
    >
      <FormError message={errorMessage} />
      <PackageFields
        register={register}
        control={control}
        errors={errors}
        savedDeadline={onlyChanges ? saved.pickupUntil : undefined}
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={isPending}>
          Save
        </Button>
        <Button variant="ghost" onClick={onClose}>
          Close
        </Button>
        {/* Always on the page, so that screen readers announce the text when it appears. */}
        <p role="status" className="ml-2 text-[16px] text-ps-200">
          {isSaved && 'Saved.'}
        </p>
      </div>
    </form>
  )
}

export default EditPackageForm
