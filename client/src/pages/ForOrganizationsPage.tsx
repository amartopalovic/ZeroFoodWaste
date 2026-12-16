import RolePage from '../components/RolePage.tsx'

const steps = [
  {
    title: 'Find packages nearby',
    text: 'See what local businesses are offering on the map.',
  },
  {
    title: 'Reserve with one click',
    text: 'Choose to collect it or ask for delivery.',
  },
  {
    title: 'Collect it or get it delivered',
    text: 'Show your pickup code at the location, or a volunteer brings it.',
  },
]

function ForOrganizationsPage() {
  return (
    <RolePage
      name="For organizations"
      title="Good food for the people you support"
      intro="Humanitarian organizations can reserve donated and discounted packages from local businesses for the people they care for."
      steps={steps}
      button={{
        label: 'Sign up as an organization',
        to: '/signup?role=recipient&type=organization',
      }}
    />
  )
}

export default ForOrganizationsPage
