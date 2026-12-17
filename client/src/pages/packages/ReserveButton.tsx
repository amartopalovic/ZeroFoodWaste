import Button from '../../components/ui/Button.tsx'
import FormError from '../../components/ui/FormError.tsx'
import { useReserve } from '../../hooks/useReservations.ts'

type ReserveButtonProps = {
  packageId: string
  onPress: () => void
}

function ReserveButton({ packageId, onPress }: ReserveButtonProps) {
  const reserve = useReserve(packageId)

  const onClick = () => {
    onPress()
    reserve.mutate()
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      <Button disabled={reserve.isPending} onClick={onClick}>
        Reserve this package
      </Button>
      <FormError message={reserve.error?.message} />
    </div>
  )
}

export default ReserveButton
