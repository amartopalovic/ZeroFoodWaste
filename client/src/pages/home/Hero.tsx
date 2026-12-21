import type { ReactNode } from 'react'
import BagIllustration from './BagIllustration.tsx'
import HeroHeadline from './HeroHeadline.tsx'
import Planet from './Planet.tsx'
import SideDecorations from './SideDecorations.tsx'

type HeroProps = {
  // Content that sits on the planet, below the tagline.
  children?: ReactNode
}

function Hero({ children }: HeroProps) {
  return (
    // Clipped, not hidden: the planet's lower half reaches below the content, and a section
    // with hidden overflow could still be scrolled inside itself, such as by a link to #how.
    <section className="hero relative isolate overflow-clip pt-(--hero-top) text-center leading-[normal]">
      <p className="mb-(--hero-eyebrow-gap) text-[clamp(16px,1.1vw,20px)] font-extralight font-stretch-condensed">
        Surplus food, shared before closing
      </p>

      <div className="relative">
        <SideDecorations />
        <HeroHeadline />
      </div>

      <div className="hero-picture pointer-events-none relative z-4 mx-auto mt-[calc(var(--title)*-.78)] w-[calc(var(--title)*1.85)]">
        <BagIllustration />
      </div>

      <div className="hero-ground relative z-3 mt-[calc(var(--title)*-.2)] min-h-[calc(var(--planet)/2)]">
        <Planet />
        <p className="px-4 pt-[clamp(120px,13vw,250px)] pb-[clamp(64px,8vw,140px)] text-[clamp(26px,2.6vw,48px)] leading-tight font-extralight tracking-[-.03em] text-ps-200">
          Surprise packages.
          <br />
          Symbolic prices.
          <br />
          Nothing wasted.
        </p>
        {children}
      </div>
    </section>
  )
}

export default Hero
