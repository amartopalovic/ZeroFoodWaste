import { zodResolver } from '@hookform/resolvers/zod'
import { getUserEditSchema, type UserEditData } from '@zfw/shared'
import type { Resolver } from 'react-hook-form'
import Button from '../../../components/ui/Button.tsx'
import FormError from '../../../components/ui/FormError.tsx'
import TextField from '../../../components/ui/TextField.tsx'
import { type AdminUser, useEditUser } from '../../../hooks/useAdmin.ts'
import { useKeepFocus } from '../../../hooks/useKeepFocus.ts'
import { useSubmitForm } from '../../../hooks/useSubmitForm.ts'
import { useRowError } from '../listError.ts'

// Everything the form can hold. The shared rules keep only what belongs to the user's role.
const getValues = (user: AdminUser) => ({
  name: user.name,
  phone: user.phone ?? '',
  businessName: user.businessName ?? '',
  closingTime: user.closingTime ?? '',
  address: user.address ?? '',
  organizationName: user.organizationName ?? '',
})

const getResolver = (user: AdminUser) =>
  zodResolver(getUserEditSchema(user) as never) as unknown as Resolver<
    ReturnType<typeof getValues>,
    unknown,
    UserEditData
  >

type EditUserFormProps = {
  user: AdminUser
  onClose: () => void
}

function EditUserForm({ user, onClose }: EditUserFormProps) {
  const editUser = useEditUser(user.id)
  const { register, errors, sectionProps } = useSubmitForm({
    resolver: getResolver(user),
    defaultValues: getValues(user),
    mutation: editUser,
    getNextValues: getValues,
  })
  const { onSubmit, isPending, isSaved } = sectionProps
  const errorMessage = useRowError(sectionProps.errorMessage, editUser.reset)
  useKeepFocus(isPending)

  // The browser must not fill in the admin's own details.
  const field = (name: keyof ReturnType<typeof getValues>) => ({
    ...register(name),
    autoComplete: 'off',
    error: errors[name]?.message,
  })

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      aria-label={`Edit ${user.name}`}
      className="mt-6 grid max-w-[608px] gap-6"
    >
      <FormError message={errorMessage} />
      <TextField {...field('name')} label="Name" />
      <TextField {...field('phone')} label="Phone" hint="Optional" type="tel" />
      {user.role === 'donator' && (
        <>
          <TextField {...field('businessName')} label="Business name" />
          <TextField
            {...field('closingTime')}
            label="Closing time"
            type="time"
          />
          <TextField
            {...field('address')}
            label="Address"
            hint="Optional. Shown next to the pin on the map."
          />
        </>
      )}
      {user.recipientType === 'organization' && (
        <TextField {...field('organizationName')} label="Organization name" />
      )}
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

export default EditUserForm
