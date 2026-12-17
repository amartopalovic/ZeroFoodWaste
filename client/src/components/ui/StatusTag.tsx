type StatusTagProps = {
  status: string
  // For a status that stops someone, such as Blocked
  isDanger?: boolean
}

// The status of a package or a reservation, next to its title
function StatusTag({ status, isDanger = false }: StatusTagProps) {
  return (
    <p
      className={`shrink-0 rounded-md border px-2 py-0.5 text-[14px] leading-[normal] font-semibold font-stretch-semi-condensed ${isDanger ? 'border-danger text-danger' : 'border-ps-700 text-ps-200'}`}
    >
      {status}
    </p>
  )
}

export default StatusTag
