import Button from '../components/ui/Button.tsx'
import { usePageTitle } from '../hooks/usePageTitle.ts'

// For every address that no other page has
function NotFoundPage() {
  usePageTitle('Page not found')

  return (
    <div className="mx-auto max-w-[1280px] px-4 pt-[clamp(40px,5vw,88px)] pb-24">
      <h1 className="text-[clamp(36px,4vw,56px)] leading-none font-black font-stretch-85%">
        Page not found
      </h1>
      <p className="mt-5 mb-8 text-[18px] text-ps-100">
        This page does not exist.
      </p>
      <Button to="/">Go to the homepage</Button>
    </div>
  )
}

export default NotFoundPage
