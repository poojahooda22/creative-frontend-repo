/**
 * Every visible word of the page. Clerestory, its homes, places, prices and figures are invented
 * for this study. The sun times on the page are not: they are computed in sun.ts.
 */
import courtMorning from './assets/home-court-am.webp'
import courtEvening from './assets/home-court-pm.webp'
import stackMorning from './assets/home-stack-am.webp'
import stackEvening from './assets/home-stack-pm.webp'
import gableMorning from './assets/home-gable-am.webp'
import gableEvening from './assets/home-gable-pm.webp'
import patioMorning from './assets/home-patio-am.webp'
import patioEvening from './assets/home-patio-pm.webp'

export interface Home {
  id: string
  name: string
  place: string
  price: string
  size: string
  /** One line about the home in each light. */
  morning: { hour: number; line: string; image: string }
  evening: { hour: number; line: string; image: string }
}

export const BRAND = 'Clerestory'

export const NAV = [
  { label: 'Homes', href: '#homes' },
  { label: 'Light', href: '#light' },
  { label: 'Questions', href: '#questions' },
] as const

export const HERO = {
  title: 'Live where the light is good.',
  body: 'We model every home and its sun, hour by hour, so you know its mornings before you visit.',
  primary: 'See the homes',
  secondary: 'How we read light',
  book: 'Book a viewing',
  alt: 'A white scale model of a house with a slatted roof, a deck, a pool and three trees. Its shadows move as the sun crosses the sky.',
} as const

export const HOMES_TITLE = 'Four homes, each at its best hour.'

export const HOMES: readonly Home[] = [
  {
    id: 'court',
    name: 'Court House',
    place: 'Quarry Road, Beacon',
    price: '$1,280,000',
    size: '3 bedrooms, 182 m²',
    morning: { hour: 8.4, line: 'Sun comes through the slatted roof and stripes the living room floor.', image: courtMorning },
    evening: { hour: 17.2, line: 'The deck and the pool hold the sun until it sets.', image: courtEvening },
  },
  {
    id: 'stack',
    name: 'Stack House',
    place: 'Tanner Street, Portland',
    price: '$940,000',
    size: '2 bedrooms, 126 m²',
    morning: { hour: 9.3, line: 'The upper floor is turned south, so breakfast is in full sun.', image: stackMorning },
    evening: { hour: 16.6, line: 'The roof garden is the last place on the street in the light.', image: stackEvening },
  },
  {
    id: 'gable',
    name: 'Gable House',
    place: 'Mill Race, Stowe',
    price: '$715,000',
    size: '4 bedrooms, 204 m²',
    morning: { hour: 8.0, line: 'Three south windows light the whole length of the house by eight.', image: gableMorning },
    evening: { hour: 17.6, line: 'The porch faces the low sun, with the trees behind it.', image: gableEvening },
  },
  {
    id: 'patio',
    name: 'Patio House',
    place: 'Orchard Row, Kingston',
    price: '$1,060,000',
    size: '3 bedrooms, 168 m²',
    morning: { hour: 10.2, line: 'Nine round skylights put a moving dot of sun in every room.', image: patioMorning },
    evening: { hour: 16.2, line: 'The court stays bright after the rooms around it have dimmed.', image: patioEvening },
  },
]

export const LIGHT = {
  title: 'The same house, three seasons.',
  body: 'Light changes more through the year than through the day. These are the hours the sun is up at 41° north, in solar time.',
  columns: ['Season', 'Sunrise', 'Sunset', 'Sun is up for', 'Height at noon'],
} as const

export const QUESTIONS_TITLE = 'Questions people ask first.'

export const QUESTIONS = [
  {
    question: 'How do you model a home’s light?',
    answer:
      'We build the house and its neighbours to scale, set its true compass bearing, then run the sun across it for every hour of the year.',
  },
  {
    question: 'Can I view a home at the hour I would use it?',
    answer:
      'Yes. Pick an hour on any listing and we book the viewing for that hour, so you see the light you were shown.',
  },
  {
    question: 'What is in a light report?',
    answer:
      'First and last direct sun in each main room, hours of sun in December and June, and any shade from trees or buildings nearby.',
  },
  {
    question: 'Where do you work?',
    answer: 'The Hudson Valley, Vermont and the coast of Maine.',
  },
] as const

export const CLOSING = {
  title: 'See it at the hour you would live in it.',
  action: 'Book a viewing',
} as const

export const FOOTER = {
  note: 'Clerestory, its homes, prices and figures are invented for this study. The sun times are real.',
  credit: 'A study after the Realest page on SceneAI. Models built and rendered in Blender; the hero is live three.js.',
} as const

export const FALLBACK = 'The live model needs WebGL 2, which this browser did not provide.'
