import { useEffect, useRef } from 'react'
import TextField from '../../../components/ui/TextField.tsx'

const PAUSE_MS = 300

type SearchFieldProps = {
  label: string
  // Called shortly after typing stops
  onSearch: (text: string) => void
}

function SearchField({ label, onSearch }: SearchFieldProps) {
  const timer = useRef<number>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  return (
    <TextField
      label={label}
      type="search"
      autoComplete="off"
      // The server accepts no more.
      maxLength={200}
      onChange={({ target }) => {
        clearTimeout(timer.current)
        timer.current = window.setTimeout(
          () => onSearch(target.value.trim()),
          PAUSE_MS,
        )
      }}
      className="max-w-[608px]"
    />
  )
}

export default SearchField
