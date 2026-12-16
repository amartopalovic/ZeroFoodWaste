import Button from './Button.tsx'

const steps = [
  {
    title: '30–60 minutes before closing',
    text: 'A business announces a surprise package of surplus food, at a symbolic price or as a free donation for humanitarian organizations and citizens.',
  },
  {
    title: 'One click',
    text: 'You reserve the package with one click and collect it at the location.',
  },
  {
    title: "Can't get there?",
    text: 'A volunteer picks up the package and brings it to you.',
  },
]

function HowItWorks() {
  return (
    <section
      id="how"
      aria-labelledby="how-title"
      className="mx-auto grid max-w-[1280px] gap-10 border-t border-ps-800 px-4 pt-12 pb-24 text-left text-[18px] leading-normal max-desktop:pt-10"
    >
      <div>
        <h2
          id="how-title"
          className="text-[clamp(32px,4vw,72px)] leading-none font-black font-stretch-85%"
        >
          How it works
        </h2>
        <p className="mt-4 max-w-[56ch] text-ps-100">
          Zero Food Waste connects businesses with people in need through
          discounted or donated surplus food, reducing waste and supporting
          communities.
        </p>
      </div>

      <ol className="grid grid-cols-3 gap-14 max-navbar:grid-cols-1 max-navbar:gap-8">
        {steps.map(({ title, text }) => (
          <li key={title} className="border-t-2 border-ps-500 pt-[18px]">
            <h3 className="text-[22px] leading-[1.2] font-extrabold font-stretch-90%">
              {title}
            </h3>
            <p className="mt-2 max-w-[56ch] text-ps-100">{text}</p>
          </li>
        ))}
      </ol>

      <div className="flex flex-wrap gap-3">
        <Button to="/signup?role=recipient">Reserve a package</Button>
        <Button to="/signup?role=donator" variant="ghost">
          Announce a package
        </Button>
        <Button to="/for-volunteers" variant="ghost">
          Become a volunteer
        </Button>
      </div>
    </section>
  )
}

export default HowItWorks
