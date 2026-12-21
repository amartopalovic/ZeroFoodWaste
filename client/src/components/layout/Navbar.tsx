import {
  type FocusEvent,
  type KeyboardEvent,
  useEffect,
  useRef,
  useState,
} from 'react'
import { Link } from 'react-router'
import { useCurrentUser, useLogOut } from '../../hooks/useAuth.ts'
import { useKeepFocus } from '../../hooks/useKeepFocus.ts'
import Button from '../ui/Button.tsx'
import Logo from '../ui/Logo.tsx'
import NotificationBell from './NotificationBell.tsx'

const visitorLinks = [
  { label: 'Donate', to: '/donate' },
  { label: 'How it works', to: '/#how' },
  { label: 'For businesses', to: '/for-businesses' },
  { label: 'For organizations', to: '/for-organizations' },
]

const userLinks = [
  { label: 'Packages', to: '/packages' },
  { label: 'Donate', to: '/donate' },
  { label: 'Dashboard', to: '/dashboard' },
  { label: 'Settings', to: '/settings' },
]

// In the menu panel the small buttons take the size of the other menu entries.
const panelButton = 'max-navbar:px-5 max-navbar:py-3 max-navbar:text-[18px]'

function Navbar() {
  const [isOpen, setIsOpen] = useState(false)
  const closeMenu = () => setIsOpen(false)
  const { user, isPending, error } = useCurrentUser()
  const menuButton = useRef<HTMLButtonElement>(null)
  const logOut = useLogOut()
  useKeepFocus(logOut.isPending)

  // The login can also end in another way. The message must not come back with the next one.
  const { reset: resetLogOut } = logOut
  useEffect(() => {
    if (!user) resetLogOut()
  }, [user, resetLogOut])

  // While it is not known whether someone is logged in, also after a failed check, neither
  // set of links is shown.
  const isLoggedOut = !isPending && !error && !user
  // The admin gets no notifications.
  const hasBell = user !== null && user.role !== 'admin'
  const links = user ? userLinks : isLoggedOut ? visitorLinks : []

  // Escape closes the menu panel, and the keyboard goes back to its button.
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !isOpen) return
    closeMenu()
    menuButton.current?.focus()
  }
  // When the keyboard leaves the panel, it closes, so that nothing hidden under it is reached.
  // Not when the window was left, or when a button was disabled for its request.
  const onBlur = ({ currentTarget, relatedTarget }: FocusEvent) => {
    if (relatedTarget && !currentTarget.contains(relatedTarget)) closeMenu()
  }

  return (
    <header
      onKeyDown={onKeyDown}
      className="relative z-10 border-b border-ps-900 bg-ps-950 leading-[normal]"
    >
      <div className="mx-auto flex h-[68px] max-w-[1280px] items-center gap-7 px-4 max-desktop:gap-3">
        <Logo to={user ? '/packages' : '/'} onClick={closeMenu} />
        {/* At 870px and below, the bell stays in the bar, next to the Menu button. */}
        <div className="ml-auto flex shrink-0 items-center gap-3 max-desktop:gap-2 navbar:hidden">
          <Link
            to="/donate"
            className="text-sm font-bold text-ps-300"
            onClick={closeMenu}
          >
            Donate
          </Link>
          {hasBell && <NotificationBell onClick={closeMenu} />}
          <button
            ref={menuButton}
            type="button"
            aria-expanded={isOpen}
            aria-controls="main-menu"
            onClick={() => setIsOpen(!isOpen)}
            className="rounded-md border border-ps-700 px-3.5 py-2.5 text-[15px] font-semibold font-stretch-semi-condensed"
          >
            Menu
          </button>
        </div>
        <nav
          id="main-menu"
          aria-label="Main"
          onBlur={onBlur}
          className={`flex min-w-0 flex-1 items-center gap-7 text-[15px] font-medium max-navbar:absolute max-navbar:inset-x-0 max-navbar:top-[69px] max-navbar:flex-col max-navbar:items-stretch max-navbar:gap-5 max-navbar:border-b max-navbar:border-ps-800 max-navbar:bg-ps-950 max-navbar:px-4 max-navbar:pt-5 max-navbar:pb-7 max-navbar:text-[18px] ${isOpen ? '' : 'max-navbar:hidden'}`}
        >
          {links.map(({ label, to }) => (
            <Link
              key={to}
              to={to}
              onClick={closeMenu}
              className={
                to === '/donate'
                  ? 'font-bold text-ps-300 max-navbar:hidden'
                  : 'hover:text-ps-200'
              }
            >
              {label}
            </Link>
          ))}
          {isLoggedOut && (
            <>
              <Button
                to="/login"
                variant="ghost"
                size="small"
                onClick={closeMenu}
                className={`ml-auto max-navbar:ml-0 ${panelButton}`}
              >
                Log in
              </Button>
              <Button
                to="/signup"
                size="small"
                onClick={closeMenu}
                className={panelButton}
              >
                Sign up
              </Button>
            </>
          )}
          {user && (
            <>
              {hasBell && (
                <NotificationBell
                  onClick={closeMenu}
                  className="-mr-3 ml-auto max-navbar:hidden"
                />
              )}
              {/* In the panel a long name wraps. In the bar it is cut, and shows in full on
                  hover. Screen readers always get all of it. */}
              <span
                title={user.name}
                className={`min-w-0 text-ps-200 max-navbar:wrap-anywhere navbar:truncate ${hasBell ? '' : 'ml-auto max-navbar:ml-0'}`}
              >
                {user.name}
              </span>
              <Button
                variant="ghost"
                size="small"
                disabled={logOut.isPending}
                onClick={() => {
                  closeMenu()
                  // In the menu panel this button is now hidden. Where there is no panel,
                  // the Menu button is hidden instead and this does nothing.
                  menuButton.current?.focus()
                  logOut.mutate()
                }}
                className={`shrink-0 ${panelButton}`}
              >
                Log out
              </Button>
            </>
          )}
        </nav>
      </div>
      {user && logOut.isError && (
        <div className="border-t border-ps-900">
          <p
            role="alert"
            className="mx-auto max-w-[1280px] px-4 py-3 text-[16px] text-danger"
          >
            Logging out failed. Try again.
          </p>
        </div>
      )}
    </header>
  )
}

export default Navbar
