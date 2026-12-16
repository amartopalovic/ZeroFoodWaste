import { usePageTitle } from '../../hooks/usePageTitle.ts'
import Button from '../../components/ui/Button.tsx'
import Steps, { type Step } from '../../components/ui/Steps.tsx'

type RolePageProps = {
  name: string
  title: string
  intro: string
  steps: Step[]
  button: { label: string; to: string }
}

// The shared structure of the For businesses, For organizations and For volunteers pages.
function RolePage({ name, title, intro, steps, button }: RolePageProps) {
  usePageTitle(name)

  return (
    <div className="mx-auto grid max-w-[1280px] gap-10 px-4 pt-[clamp(56px,5.9vw,112px)] pb-24 text-[18px] leading-normal">
      <div>
        <p className="mb-4 text-[clamp(16px,1.1vw,20px)] leading-[normal] font-extralight font-stretch-condensed">
          {name}
        </p>
        <h1 className="text-[clamp(40px,5vw,88px)] leading-none font-black text-balance font-stretch-85%">
          {title}
        </h1>
        <p className="mt-6 max-w-[56ch] text-ps-100">{intro}</p>
      </div>

      <Steps steps={steps} headingLevel="h2" />

      <div>
        <Button to={button.to}>{button.label}</Button>
      </div>
    </div>
  )
}

export default RolePage
