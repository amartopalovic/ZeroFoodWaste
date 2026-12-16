import RolePage from '../components/RolePage.tsx'

const steps = [
  {
    title: 'Announce a package',
    text: 'Post it in a few seconds, 30–60 minutes before closing.',
  },
  {
    title: 'Someone reserves it',
    text: 'You prepare the package and mark it ready.',
  },
  {
    title: 'Hand it over',
    text: 'The recipient or a volunteer shows a pickup code and you confirm it.',
  },
]

function ForBusinessesPage() {
  return (
    <RolePage
      name="For businesses"
      title="Turn surplus into support"
      intro="Bakeries, restaurants and shops end the day with good food left over. Offer it as a surprise package before closing, at a symbolic price or as a free donation."
      steps={steps}
      button={{ label: 'Sign up as a business', to: '/signup?role=donator' }}
    />
  )
}

export default ForBusinessesPage
