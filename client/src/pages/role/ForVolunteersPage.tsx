import RolePage from './RolePage.tsx'

const steps = [
  {
    title: 'Get verified',
    text: 'Request a review on your dashboard. Show your photo ID in person to an administrator to unlock the delivery map.',
  },
  { title: 'Accept one', text: 'You take one delivery at a time.' },
  {
    title: 'Pick up and deliver',
    text: 'Show the pickup code at the business, then bring the package.',
  },
]

function ForVolunteersPage() {
  return (
    <RolePage
      name="For volunteers"
      title="Bring a package to someone who can't come"
      intro="Some people cannot reach the pickup location. As a volunteer, you pick up their package and bring it to their door."
      steps={steps}
      button={{ label: 'Sign up as a volunteer', to: '/signup?role=volunteer' }}
    />
  )
}

export default ForVolunteersPage
