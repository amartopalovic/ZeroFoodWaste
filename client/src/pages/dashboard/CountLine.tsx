type CountLineProps = {
  label: string
  // Missing while loading
  count?: number
}

// The line below the dashboard's title. It keeps its height while loading, so that the page
// does not jump.
function CountLine({ label, count }: CountLineProps) {
  return (
    <p className="-mt-5 mb-10 min-h-lh text-[18px] leading-normal text-ps-100">
      {count !== undefined && `${label}: ${count}`}
    </p>
  )
}

export default CountLine
