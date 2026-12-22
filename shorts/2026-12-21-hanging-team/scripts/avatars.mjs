// Downloads the team's illustrated portraits into src/team/avatars/. They are Micah Lanier's "Avatar Illustration
// System" (CC BY 4.0, https://www.figma.com/community/file/829741575478342595) as drawn by DiceBear's `micah` style,
// with every feature chosen here rather than left to a random seed. Each SVG keeps its licence and credit in its
// own <metadata>. Run again only to change a portrait: node scripts/avatars.mjs
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const API = 'https://api.dicebear.com/9.x/micah/svg'
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'team', 'avatars')

// Framing for the card's photo (a little wider than tall): the head with room above it, the shoulders cut by the
// bottom edge. Everyone faces left, the way the endless row travels (the page mirrors a row that moves right).
const FRAME = { scale: '92', translateY: '6' }
const NONE = { glassesProbability: '0', earringsProbability: '0', facialHairProbability: '0' }

const PEOPLE = {
  ines: {
    ...NONE, baseColor: 'f9c9b6', hair: 'pixie', hairColor: '77311d', eyes: 'smiling', eyebrows: 'up',
    mouth: 'smile', nose: 'curve', ears: 'attached', earrings: 'hoop', earringColor: 'f4d150', earringsProbability: '100',
    shirt: 'collared', shirtColor: '6bd9e9',
  },
  kai: {
    ...NONE, baseColor: 'f9c9b6', hair: 'dannyPhantom', hairColor: '000000', eyes: 'eyes', eyebrows: 'up',
    mouth: 'laughing', nose: 'pointed', ears: 'attached', glasses: 'round', glassesColor: '000000', glassesProbability: '100',
    shirt: 'crew', shirtColor: 'f4d150',
  },
  ravi: {
    ...NONE, baseColor: 'ac6651', hair: 'fonze', hairColor: '000000', eyes: 'smiling', eyebrows: 'down', mouth: 'smile',
    nose: 'tound', ears: 'detached', facialHair: 'scruff', facialHairColor: '000000', facialHairProbability: '100',
    shirt: 'open', shirtColor: '9287ff',
  },
  sofia: {
    ...NONE, baseColor: 'f9c9b6', hair: 'full', hairColor: 'f4d150', eyes: 'round', eyebrows: 'eyelashesUp', mouth: 'smirk',
    nose: 'curve', ears: 'attached', glasses: 'square', glassesColor: '000000', glassesProbability: '100', earrings: 'stud',
    earringColor: 'ffffff', earringsProbability: '100', shirt: 'collared', shirtColor: 'fc909f',
  },
  amara: {
    ...NONE, baseColor: '77311d', hair: 'full', hairColor: '000000', eyes: 'smiling', eyebrows: 'eyelashesUp',
    mouth: 'laughing', nose: 'tound', ears: 'attached', earrings: 'hoop', earringColor: 'f4d150', earringsProbability: '100',
    shirt: 'crew', shirtColor: 'fc909f',
  },
  mateo: {
    ...NONE, baseColor: 'ac6651', hair: 'dougFunny', hairColor: '000000', eyes: 'eyes', eyebrows: 'up', mouth: 'smile',
    nose: 'pointed', ears: 'attached', facialHair: 'beard', facialHairColor: '000000', facialHairProbability: '100',
    shirt: 'open', shirtColor: 'f4d150',
  },
  hana: {
    ...NONE, baseColor: 'f9c9b6', hair: 'pixie', hairColor: '000000', eyes: 'round', eyebrows: 'eyelashesDown', mouth: 'smile',
    nose: 'curve', ears: 'attached', earrings: 'stud', earringColor: '6bd9e9', earringsProbability: '100',
    shirt: 'collared', shirtColor: '9287ff',
  },
  leon: {
    ...NONE, baseColor: 'f9c9b6', hair: 'mrClean', hairColor: 'f9c9b6', eyes: 'eyes', eyebrows: 'down', mouth: 'smirk',
    nose: 'pointed', ears: 'detached', facialHair: 'beard', facialHairColor: '77311d', facialHairProbability: '100',
    glasses: 'round', glassesColor: '9287ff', glassesProbability: '100', shirt: 'crew', shirtColor: '6bd9e9',
  },
  priya: {
    ...NONE, baseColor: 'ac6651', hair: 'full', hairColor: '77311d', eyes: 'smilingShadow', eyeShadowColor: 'e0ddff',
    eyebrows: 'eyelashesUp', mouth: 'smile', nose: 'curve', ears: 'attached', glasses: 'square', glassesColor: 'fc909f',
    glassesProbability: '100', shirt: 'collared', shirtColor: 'ffeba4',
  },
  tomas: {
    ...NONE, baseColor: 'f9c9b6', hair: 'fonze', hairColor: '77311d', eyes: 'smiling', eyebrows: 'up', mouth: 'laughing',
    nose: 'tound', ears: 'attached', facialHair: 'scruff', facialHairColor: '77311d', facialHairProbability: '100',
    shirt: 'crew', shirtColor: '9287ff',
  },
  noor: {
    ...NONE, baseColor: 'ac6651', hair: 'turban', hairColor: '6bd9e9', eyes: 'eyesShadow', eyeShadowColor: 'ffedef',
    eyebrows: 'eyelashesUp', mouth: 'smile', nose: 'curve', ears: 'attached', earrings: 'stud', earringColor: 'f4d150',
    earringsProbability: '100', shirt: 'collared', shirtColor: 'ffffff',
  },
  elliot: {
    ...NONE, baseColor: '77311d', hair: 'mrT', hairColor: '000000', eyes: 'eyes', eyebrows: 'up', mouth: 'smile',
    nose: 'tound', ears: 'detached', glasses: 'round', glassesColor: 'f4d150', glassesProbability: '100',
    shirt: 'open', shirtColor: '6bd9e9',
  },
}

mkdirSync(OUT, { recursive: true })
for (const [slug, options] of Object.entries(PEOPLE)) {
  const url = `${API}?${new URLSearchParams({ seed: slug, ...FRAME, ...options })}`
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${slug}: ${response.status} ${await response.text()}`)
  const svg = await response.text()
  if (!svg.includes('creativecommons.org/licenses/by/4.0')) throw new Error(`${slug}: the SVG no longer carries its CC BY 4.0 credit`)
  writeFileSync(join(OUT, `${slug}.svg`), svg)
  console.log(`${slug}.svg ${svg.length} bytes`)
}
