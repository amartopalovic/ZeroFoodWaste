import Hero from './Hero.tsx'
import HowItWorks from './HowItWorks.tsx'
import { usePageTitle } from '../../hooks/usePageTitle.ts'

function HomePage() {
  usePageTitle()

  return (
    <Hero>
      <HowItWorks />
    </Hero>
  )
}

export default HomePage
