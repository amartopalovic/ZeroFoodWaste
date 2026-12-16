import { usePageTitle } from '../hooks/usePageTitle.ts'

function ComingSoonPage() {
  usePageTitle('Coming soon')

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-24">
      <h1 className="text-4xl font-black font-stretch-condensed">
        This page is coming soon
      </h1>
    </div>
  )
}

export default ComingSoonPage
