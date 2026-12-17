import type { PackageCategory, Pin, ProfileData, SignupData } from '@zfw/shared'

// What the demo data consists of (docs/plan/17-finish.md).

// The only mark of a demo account. Addresses that end in .test can never receive mail.
export const DEMO_EMAIL_ENDING = '@demo.zerofoodwaste.test'
export const DEMO_PASSWORD = 'DemoPass2026'

// Applies to each role on its own, so that every role keeps its own fields
type WithoutPassword<Data> = Data extends unknown
  ? Omit<Data, 'password'>
  : never

type DemoAccount = {
  // What the signup form asks for, and what is added later in Settings
  signup: WithoutPassword<SignupData>
  profile: ProfileData
}

const pin = (latitude: number, longitude: number): Pin => ({
  latitude,
  longitude,
})

// No phone number in Bosnia and Herzegovina starts with 00 after the country code.
const phone = (number: number) =>
  `+387 00 000 ${String(number).padStart(3, '0')}`

function business(
  number: number,
  businessName: string,
  place: string,
  pickupPin: Pin,
  closingTime: string,
): DemoAccount {
  return {
    signup: {
      email: `business${number}${DEMO_EMAIL_ENDING}`,
      role: 'donator',
      name: `Demo Donator ${number}`,
      businessName,
    },
    profile: {
      phone: phone(number),
      address: `${place}, Sarajevo`,
      pickupPin,
      closingTime,
    },
  }
}

function citizen(number: number, place: string, deliveryPin: Pin): DemoAccount {
  return {
    signup: {
      email: `recipient${number}${DEMO_EMAIL_ENDING}`,
      role: 'recipient',
      recipientType: 'citizen',
      name: `Demo Recipient ${number}`,
    },
    profile: {
      phone: phone(100 + number),
      deliveryAddress: `${place}, Sarajevo`,
      deliveryPin,
    },
  }
}

export const demoAccounts = {
  business1: business(
    1,
    'Demo Pekara Baščaršija',
    'Baščaršija',
    pin(43.8594, 18.4311),
    '20:00',
  ),
  business2: business(
    2,
    'Demo Bistro Marijin Dvor',
    'Marijin Dvor',
    pin(43.8561, 18.408),
    '22:00',
  ),
  business3: business(
    3,
    'Demo Market Grbavica',
    'Grbavica',
    pin(43.848, 18.39),
    '21:00',
  ),
  business4: business(
    4,
    'Demo Slastičarna Koševo',
    'Koševo',
    pin(43.869, 18.4128),
    '21:30',
  ),
  business5: business(
    5,
    'Demo Restoran Ilidža',
    'Ilidža',
    pin(43.8305, 18.3079),
    '23:00',
  ),
  business6: business(
    6,
    'Demo Pekara Dobrinja',
    'Dobrinja',
    pin(43.8285, 18.349),
    '20:30',
  ),
  recipient1: {
    signup: {
      email: `recipient1${DEMO_EMAIL_ENDING}`,
      role: 'recipient',
      recipientType: 'organization',
      name: 'Demo Recipient 1',
      organizationName: 'Demo Udruženje Solidarnost',
    },
    profile: { phone: phone(101) },
  },
  recipient2: citizen(2, 'Čengić Vila', pin(43.8497, 18.3724)),
  recipient3: citizen(3, 'Alipašino Polje', pin(43.8445, 18.3478)),
  volunteer1: {
    signup: {
      email: `volunteer1${DEMO_EMAIL_ENDING}`,
      role: 'volunteer',
      name: 'Demo Volunteer 1',
    },
    profile: { phone: phone(201) },
  },
} satisfies Record<string, DemoAccount>

export type DemoAccountName = keyof typeof demoAccounts

export type DemoPackage = {
  business: DemoAccountName
  title: string
  category: PackageCategory
  // In KM, or 0 for a free one
  price: number
  // From the moment of the run until the pickup deadline. Between two and six hours.
  minutes: number
  // How many identical ones
  count?: number
}

export const availablePackages: DemoPackage[] = [
  {
    business: 'business1',
    title: 'Bread and pastry bag',
    category: 'bakery',
    price: 0,
    minutes: 130,
    count: 2,
  },
  {
    business: 'business2',
    title: 'Lunch surprise',
    category: 'meals',
    price: 3,
    minutes: 165,
  },
  {
    business: 'business3',
    title: 'Fruit and vegetable box',
    category: 'groceries',
    price: 2,
    minutes: 200,
  },
  {
    business: 'business4',
    title: 'Cake box',
    category: 'other',
    price: 2.5,
    minutes: 235,
  },
  {
    business: 'business6',
    title: 'Morning pastry bag',
    category: 'bakery',
    price: 1,
    minutes: 270,
  },
  {
    business: 'business6',
    title: 'Burek box',
    category: 'meals',
    price: 0,
    minutes: 305,
  },
  {
    business: 'business5',
    title: 'Dinner for two',
    category: 'meals',
    price: 0,
    minutes: 345,
  },
]

// The four packages with a story. The plan gives them no category or price.
export const collectedPackage: DemoPackage = {
  business: 'business1',
  title: 'Bread bag',
  category: 'bakery',
  price: 0,
  minutes: 150,
}
export const deliveredPackage: DemoPackage = {
  business: 'business3',
  title: 'Grocery bag',
  category: 'groceries',
  price: 2,
  minutes: 180,
}
export const reservedPackage: DemoPackage = {
  business: 'business2',
  title: 'Soup and bread',
  category: 'meals',
  price: 2,
  minutes: 240,
}
export const requestedPackage: DemoPackage = {
  business: 'business4',
  title: 'Sweet surprise',
  category: 'other',
  price: 1.5,
  minutes: 300,
}
