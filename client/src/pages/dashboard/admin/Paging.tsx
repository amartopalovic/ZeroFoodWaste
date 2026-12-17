import { useEffect, useRef } from 'react'
import Button from '../../../components/ui/Button.tsx'
import type { Pages } from '../../../hooks/useAdmin.ts'

type PagingProps = {
  pages: Pages
  // What the list holds, such as "user" and "users"
  one: string
  many: string
  onChoose: (page: number) => void
}

// Below a list that has pages
function Paging({
  pages: { page, pageCount, total },
  one,
  many,
  onChoose,
}: PagingProps) {
  const previousButton = useRef<HTMLButtonElement>(null)
  const nextButton = useRef<HTMLButtonElement>(null)

  // On the first and the last page the pressed button is disabled and loses the keyboard, so
  // the other one takes it.
  const pressed = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (pressed.current?.disabled) {
      const other =
        pressed.current === nextButton.current ? previousButton : nextButton
      other.current?.focus({ preventScroll: true })
    }
    pressed.current = null
  }, [page])

  const choose = (button: HTMLButtonElement | null, next: number) => {
    pressed.current = button
    onChoose(next)
  }

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-ps-800 pt-5">
      <div className="flex gap-3">
        <Button
          ref={previousButton}
          variant="ghost"
          size="small"
          disabled={page <= 1}
          // The list can have become shorter in the meantime.
          onClick={() =>
            choose(previousButton.current, Math.min(page - 1, pageCount))
          }
        >
          Previous
        </Button>
        <Button
          ref={nextButton}
          variant="ghost"
          size="small"
          disabled={page >= pageCount}
          onClick={() => choose(nextButton.current, page + 1)}
        >
          Next
        </Button>
      </div>
      <p role="status" className="text-[16px] text-ps-100">
        Page {page} of {pageCount} · {total} {total === 1 ? one : many}
      </p>
    </div>
  )
}

export default Paging
