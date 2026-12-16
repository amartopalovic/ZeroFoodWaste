import { useEffect } from 'react'

const SITE_NAME = 'Zero Food Waste'

// Sets the browser tab title. Every page calls this; without a name it is the site name.
export function usePageTitle(name?: string) {
  useEffect(() => {
    document.title = name ? `${name} | ${SITE_NAME}` : SITE_NAME
  }, [name])
}
