// The page a logged-out visitor wanted travels in the address of the login and signup pages,
// for example /login?returnTo=%2Fdashboard.
const PARAM = 'returnTo'

export function withReturnAddress(path: string, returnAddress?: string) {
  if (!returnAddress) return path
  return `${path}?${new URLSearchParams({ [PARAM]: returnAddress })}`
}

// Anyone can write such a link, so only an address inside this site is accepted. Otherwise a
// link to our login page could lead to another website.
export function getReturnAddress(params: URLSearchParams) {
  const value = params.get(PARAM)
  const { origin } = window.location
  if (!value || !URL.canParse(value, origin)) return undefined

  const url = new URL(value, origin)
  // A path that starts with two slashes would be read as the name of another website.
  if (url.origin !== origin || url.pathname.startsWith('//')) return undefined
  return url.pathname + url.search + url.hash
}
