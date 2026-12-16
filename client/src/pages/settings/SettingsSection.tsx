import { type ComponentProps, type ReactNode, useId } from 'react'
import Button from '../../components/ui/Button.tsx'
import FormError from '../../components/ui/FormError.tsx'

type SettingsSectionProps = {
  title: string
  button: string
  buttonVariant?: ComponentProps<typeof Button>['variant']
  successMessage?: string
  // These four come from useSettingsForm.
  onSubmit: ComponentProps<'form'>['onSubmit']
  isPending: boolean
  errorMessage?: string
  isSaved: boolean
  children: ReactNode
}

// One section of the Settings page: a title and a form with its own button.
function SettingsSection({
  title,
  button,
  buttonVariant,
  successMessage,
  onSubmit,
  isPending,
  errorMessage,
  isSaved,
  children,
}: SettingsSectionProps) {
  const titleId = useId()

  return (
    <section
      aria-labelledby={titleId}
      className="border-t border-ps-800 pt-10 pb-12"
    >
      <h2
        id={titleId}
        className="mb-6 text-[28px] leading-[1.1] font-extrabold font-stretch-90%"
      >
        {title}
      </h2>
      <form noValidate onSubmit={onSubmit} className="grid gap-6">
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
    </section>
  )
}

export default SettingsSection
