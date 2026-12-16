import Hero from '../components/Hero.tsx'
import HowItWorks from '../components/HowItWorks.tsx'
import { usePageTitle } from '../hooks/usePageTitle.ts'

function HomePage() {
  usePageTitle()

  return (
    <Hero>
      <HowItWorks />
    </Hero>
  )
}

export default HomePage
