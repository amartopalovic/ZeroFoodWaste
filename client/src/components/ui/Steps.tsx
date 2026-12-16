export type Step = {
  title: string
  text: string
}

type StepsProps = {
  steps: Step[]
  // The level that follows the heading above the steps on the page.
  headingLevel: 'h2' | 'h3'
}

function Steps({ steps, headingLevel: Heading }: StepsProps) {
  return (
    <ol className="grid grid-cols-3 gap-14 max-navbar:grid-cols-1 max-navbar:gap-8">
      {steps.map(({ title, text }) => (
        <li key={title} className="border-t-2 border-ps-500 pt-[18px]">
          <Heading className="text-[22px] leading-[1.2] font-extrabold font-stretch-90%">
            {title}
          </Heading>
          <p className="mt-2 max-w-[56ch] text-ps-100">{text}</p>
        </li>
      ))}
    </ol>
  )
}

export default Steps
