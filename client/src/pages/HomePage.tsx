import { ROLES } from '@zfw/shared'

// Full class names, because Tailwind only generates classes it finds in the source.
const swatches = [
  { name: 'ps-50', className: 'bg-ps-50' },
  { name: 'ps-100', className: 'bg-ps-100' },
  { name: 'ps-200', className: 'bg-ps-200' },
  { name: 'ps-300', className: 'bg-ps-300' },
  { name: 'ps-400', className: 'bg-ps-400' },
  { name: 'ps-500', className: 'bg-ps-500' },
  { name: 'ps-600', className: 'bg-ps-600' },
  { name: 'ps-700', className: 'bg-ps-700' },
  { name: 'ps-800', className: 'bg-ps-800' },
  { name: 'ps-900', className: 'bg-ps-900' },
  { name: 'ps-950', className: 'bg-ps-950' },
]

function HomePage() {
  return (
    <main className="flex min-h-screen flex-col justify-center gap-6 bg-ps-950 p-8 text-ps-50">
      <h1 className="text-6xl font-black font-stretch-condensed">
        Zero Food Waste
      </h1>
      <p className="text-lg text-ps-100">
        Surplus food from local businesses, for people who need it.
      </p>
      <p className="text-ps-100">Roles: {ROLES.join(', ')}</p>
      <ul className="flex gap-2 overflow-x-auto">
        {swatches.map(({ name, className }) => (
          <li key={name} className="min-w-14 flex-1 text-center text-sm">
            <div
              className={`mb-2 h-20 rounded-lg border border-ps-800 ${className}`}
            />
            {name}
          </li>
        ))}
      </ul>
    </main>
  )
}

export default HomePage
