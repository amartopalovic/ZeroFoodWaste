import { NOTIFICATION_SWITCHES, type NotificationSwitch } from '@zfw/shared'
import { useController } from 'react-hook-form'
import FieldError from '../../components/ui/FieldError.tsx'
import FormSection from '../../components/ui/FormSection.tsx'
import Switch from '../../components/ui/Switch.tsx'
import type { User } from '../../hooks/useAuth.ts'
import { useUpdateProfile } from '../../hooks/useSettings.ts'
import { useSubmitForm } from '../../hooks/useSubmitForm.ts'
import { getProfileResolver } from './profileResolver.ts'

const texts: Record<NotificationSwitch, { label: string; hint: string }> = {
  packageReservations: {
    label: 'Reservations of my packages',
    hint: 'When a package is reserved or its reservation is cancelled.',
  },
  packageDeliveries: {
    label: 'Deliveries of my packages',
    hint: 'When a volunteer accepts a delivery and when it is delivered.',
  },
  reservationUpdates: {
    label: 'Updates on my reservation',
    hint: 'When your package is being prepared, is ready or is cancelled.',
  },
  deliveryUpdates: {
    label: 'Updates on my delivery',
    hint: 'When a volunteer accepts, gives up or is on the way.',
  },
  deliveryRequests: {
    label: 'New delivery requests',
    hint: 'When someone asks for a delivery.',
  },
  acceptedDeliveries: {
    label: 'Updates on my deliveries',
    hint: 'When the package of your delivery is ready or the delivery is cancelled.',
  },
  sponsoredPackages: {
    label: 'Sponsored packages',
    hint: 'When a package you sponsored is collected.',
  },
}

const getValues = (user: User) => ({
  notificationPreferences: user.notificationPreferences ?? {},
})

// The switches of the user's role. The admin has none.
function NotificationsSection({ user }: { user: User }) {
  const { control, errors, sectionProps } = useSubmitForm({
    resolver: getProfileResolver<ReturnType<typeof getValues>>(user),
    defaultValues: getValues(user),
    mutation: useUpdateProfile(),
    getNextValues: getValues,
  })
  const {
    field: { value: preferences, onChange },
  } = useController({ control, name: 'notificationPreferences' })
  const names: readonly NotificationSwitch[] = NOTIFICATION_SWITCHES[user.role]

  return (
    <FormSection
      title="Notifications"
      button="Save"
      successMessage="Saved."
      {...sectionProps}
    >
      <div>
        <div className="grid gap-4 text-[16px] leading-[normal] font-semibold font-stretch-semi-condensed">
          {names.map((name) => (
            <Switch
              key={name}
              {...texts[name]}
              isOn={preferences[name] ?? true}
              onChange={(isOn) => onChange({ ...preferences, [name]: isOn })}
            />
          ))}
        </div>
        <FieldError
          id="notification-preferences-error"
          message={errors.notificationPreferences?.message}
        />
      </div>
    </FormSection>
  )
}

export default NotificationsSection
