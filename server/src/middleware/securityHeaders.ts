import helmet from 'helmet'

const TILES = 'https://tile.openstreetmap.org'

// What the Google map loads, from Google's own list for the Maps JavaScript API. Their list
// also has 'unsafe-inline' for scripts, which is left out: no page has an inline script.
// https://developers.google.com/maps/documentation/javascript/content-security-policy
const GOOGLE_DIRECTIVES = {
  scriptSrc: [
    "'self'",
    "'unsafe-eval'",
    'blob:',
    'https://*.googleapis.com',
    'https://*.gstatic.com',
    'https://*.google.com',
    'https://*.ggpht.com',
    'https://*.googleusercontent.com',
  ],
  connectSrc: [
    "'self'",
    'data:',
    'blob:',
    'https://*.googleapis.com',
    'https://*.gstatic.com',
    'https://*.google.com',
  ],
  frameSrc: ['https://*.google.com'],
  workerSrc: ['blob:'],
}
const GOOGLE_IMAGES = [
  'https://*.googleapis.com',
  'https://*.gstatic.com',
  'https://*.google.com',
  'https://*.googleusercontent.com',
]

// Helmet's own rules, plus the maps: the website may load only what is listed.
export const securityHeaders = (googleMaps: boolean) =>
  helmet({
    contentSecurityPolicy: {
      directives: {
        imgSrc: [
          "'self'",
          'data:',
          TILES,
          ...(googleMaps ? GOOGLE_IMAGES : []),
        ],
        ...(googleMaps ? GOOGLE_DIRECTIVES : {}),
      },
    },
    // OpenStreetMap refuses tiles to websites that do not say where the request comes from.
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  })
