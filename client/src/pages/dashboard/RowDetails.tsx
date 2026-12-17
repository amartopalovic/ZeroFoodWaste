import type { ReactNode } from 'react'

type RowDetailsProps = {
  title: string
  status: string
  // Next to the status
  extra?: ReactNode
  // The line below
  children: ReactNode
}

// The text of one row in a list of the dashboard
function RowDetails({ title, status, extra, children }: RowDetailsProps) {
  return (
    <div className="min-w-0 text-[16px] leading-snug wrap-anywhere">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <h3 className="text-[20px] leading-[1.2] font-extrabold font-stretch-90%">
          {title}
        </h3>
        <p className="rounded-md border border-ps-700 px-2 py-0.5 text-[14px] leading-[normal] font-semibold font-stretch-semi-condensed text-ps-200">
          {status}
        </p>
        {extra}
      </div>
      <p className="mt-1.5 text-ps-100">{children}</p>
    </div>
  )
}

export default RowDetails
