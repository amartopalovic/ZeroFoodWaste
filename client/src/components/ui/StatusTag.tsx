// The status of a package or a reservation, next to its title
function StatusTag({ status }: { status: string }) {
  return (
    <p className="shrink-0 rounded-md border border-ps-700 px-2 py-0.5 text-[14px] leading-[normal] font-semibold font-stretch-semi-condensed text-ps-200">
      {status}
    </p>
  )
}

export default StatusTag
