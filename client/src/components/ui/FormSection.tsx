import type { ComponentProps, ReactNode } from 'react'
import { useKeepFocus } from '../../hooks/useKeepFocus.ts'
import Button from './Button.tsx'
import FormError from './FormError.tsx'
import PageSection from './PageSection.tsx'

type FormSectionProps = {
  title: string
  button: string
  buttonVariant?: ComponentProps<typeof Button>['variant']
  successMessage?: string
  // These four come from useSubmitForm.
  onSubmit: ComponentProps<'form'>['onSubmit']
  isPending: boolean
  errorMessage?: string
  isSaved: boolean
  children: ReactNode
}

// A section of a page that is a form with its own button.
function FormSection({
  title,
  button,
  buttonVariant,
  successMessage,
  onSubmit,
  isPending,
  errorMessage,
  isSaved,
  children,
}: FormSectionProps) {
  // After sending, the keyboard stays on the button, unless a field's message has taken it.
  useKeepFocus(isPending)

  return (
    <PageSection title={title}>
      <form noValidate onSubmit={onSubmit} className="grid max-w-[608px] gap-6">
        <FormError message={errorMessage} />
        {children}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <Button type="submit" variant={buttonVariant} disabled={isPending}>
            {button}
          </Button>
          {/* Always on the page, so that screen readers announce the text when it appears. */}
          <p role="status" className="text-[16px] text-ps-200">
            {isSaved && successMessage}
          </p>
        </div>
      </form>
    </PageSection>
  )
}

export default FormSection
