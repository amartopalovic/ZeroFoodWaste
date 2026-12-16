import Button from '../../components/ui/Button.tsx'
import FormError from '../../components/ui/FormError.tsx'
import { type Package, useEditPackage } from '../../hooks/usePackages.ts'
import { useSubmitForm } from '../../hooks/useSubmitForm.ts'
import PackageFields from './PackageFields.tsx'
import { editResolver, getEditValues } from './packageForm.ts'

type EditPackageFormProps = {
  item: Package
  onClose: () => void
}

function EditPackageForm({ item, onClose }: EditPackageFormProps) {
  const { register, control, errors, sectionProps } = useSubmitForm({
    resolver: editResolver,
    defaultValues: getEditValues(item),
    mutation: useEditPackage(item.id),
    getNextValues: getEditValues,
  })
  const { onSubmit, isPending, errorMessage, isSaved } = sectionProps

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      aria-label={`Edit ${item.title}`}
      className="mt-6 grid max-w-[608px] gap-6"
    >
      <FormError message={errorMessage} />
      <PackageFields register={register} control={control} errors={errors} />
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
