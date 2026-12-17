import PickupCode from '../../components/ui/PickupCode.tsx'

// The code as it is shown at the counter
function BigPickupCode({ code }: { code: string }) {
  return (
    <p className="my-5 leading-none">
      <PickupCode code={code} className="block text-[clamp(72px,9vw,112px)]" />
    </p>
  )
}

export default BigPickupCode
