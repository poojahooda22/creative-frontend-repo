// Sample team. Portraits are illustrations with transparent backgrounds, drawn over each card's tint
// (scripts/avatars.mjs makes them; Micah Lanier's avatar system, CC BY 4.0).
import ines from './avatars/ines.svg'
import kai from './avatars/kai.svg'
import ravi from './avatars/ravi.svg'
import sofia from './avatars/sofia.svg'
import amara from './avatars/amara.svg'
import mateo from './avatars/mateo.svg'
import hana from './avatars/hana.svg'
import leon from './avatars/leon.svg'
import priya from './avatars/priya.svg'
import tomas from './avatars/tomas.svg'
import noor from './avatars/noor.svg'
import elliot from './avatars/elliot.svg'

export interface Person {
  name: string
  role: string
  /** Background tint behind the portrait. */
  tint: string
  /** URL of the portrait. */
  image: string
  location: string
  bio: string
  projects: readonly string[]
  email: string
}

export const PEOPLE: readonly Person[] = [
  {
    name: 'Ines Moreau',
    role: 'Creative Director',
    tint: '#efc8e4',
    image: ines,
    location: 'Lisbon, PT',
    bio: 'Keeps every project honest to its first idea.',
    projects: ['Brand / Harbor', 'Campaign / Tide'],
    email: 'ines@example.com',
  },
  {
    name: 'Kai Tanaka',
    role: 'Motion Designer',
    tint: '#dcd8ea',
    image: kai,
    location: 'Berlin, DE',
    bio: 'Makes everyday interactions feel a little more alive.',
    projects: ['Motion / Drift', 'Launch / Relay'],
    email: 'kai@example.com',
  },
  {
    name: 'Ravi Menon',
    role: 'Product Designer',
    tint: '#ebbd6a',
    image: ravi,
    location: 'Bengaluru, IN',
    bio: 'Turns messy problems into calm, useful flows.',
    projects: ['App / Field', 'System / Grain'],
    email: 'ravi@example.com',
  },
  {
    name: 'Sofia Lindqvist',
    role: 'Brand Designer',
    tint: '#ddd4ec',
    image: sofia,
    location: 'Stockholm, SE',
    bio: 'Designs brands with warmth and a point of view.',
    projects: ['Brand / Kinship', 'Editorial / Fold'],
    email: 'sofia@example.com',
  },
  {
    name: 'Amara Okafor',
    role: 'Illustrator',
    tint: '#c6e8d6',
    image: amara,
    location: 'Lagos, NG',
    bio: 'Draws the characters and spot art that give each brand a voice.',
    projects: ['Book / Sunday', 'Brand / Kola'],
    email: 'amara@example.com',
  },
  {
    name: 'Mateo Ruiz',
    role: 'Frontend Engineer',
    tint: '#c9def2',
    image: mateo,
    location: 'Mexico City, MX',
    bio: 'Builds the interfaces exactly as they were designed, then makes them fast.',
    projects: ['Site / Atlas', 'App / Field'],
    email: 'mateo@example.com',
  },
  {
    name: 'Hana Kim',
    role: 'UX Researcher',
    tint: '#f3cdb4',
    image: hana,
    location: 'Seoul, KR',
    bio: 'Talks to the people who use our work before we design a screen.',
    projects: ['Study / Commute', 'App / Field'],
    email: 'hana@example.com',
  },
  {
    name: 'Leon Fischer',
    role: '3D Artist',
    tint: '#f1e3a8',
    image: leon,
    location: 'Zurich, CH',
    bio: 'Models, lights and renders the objects in our launches.',
    projects: ['Launch / Relay', 'Product / Lumen'],
    email: 'leon@example.com',
  },
  {
    name: 'Priya Nair',
    role: 'Design Engineer',
    tint: '#d5e2c4',
    image: priya,
    location: 'Pune, IN',
    bio: 'Prototypes interactions in code so the team can feel them early.',
    projects: ['System / Grain', 'Motion / Drift'],
    email: 'priya@example.com',
  },
  {
    name: 'Tomás Silva',
    role: 'Copywriter',
    tint: '#f2c2c0',
    image: tomas,
    location: 'São Paulo, BR',
    bio: 'Writes the words on every page, from headlines to error messages.',
    projects: ['Campaign / Tide', 'Site / Atlas'],
    email: 'tomas@example.com',
  },
  {
    name: 'Noor Haddad',
    role: 'Strategist',
    tint: '#bfe6e4',
    image: noor,
    location: 'Amman, JO',
    bio: 'Works out who a brand is for before anyone opens a design tool.',
    projects: ['Brand / Harbor', 'Brand / Kola'],
    email: 'noor@example.com',
  },
  {
    name: 'Elliot Brooks',
    role: 'Sound Designer',
    tint: '#e4dcd2',
    image: elliot,
    location: 'London, UK',
    bio: 'Scores our films and makes the small sounds in our products.',
    projects: ['Launch / Relay', 'Film / Undertow'],
    email: 'elliot@example.com',
  },
]
