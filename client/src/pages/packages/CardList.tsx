import type { ReactNode, Ref } from 'react'

// The cards of the main page, in three columns or fewer
function CardList({
  children,
  ref,
}: {
  children: ReactNode
  ref?: Ref<HTMLUListElement>
}) {
  return (
    <ul
      ref={ref}
      className="grid grid-cols-3 gap-5 max-navbar:grid-cols-2 max-desktop:grid-cols-1"
    >
      {children}
    </ul>
  )
}

export default CardList
