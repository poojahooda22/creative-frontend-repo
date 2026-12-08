import type { CardMeta, CardScene, Theme } from '../engine/card'
import { drawDrop, makeDrops } from '../engine/rain'
import { LOOP, rgb } from '../engine/util'
import { Kit, type World } from '../engine/world'

// The film's own card: plain rain on a bare floor, before any company has done anything to it.
// It opens the film, sits in the middle of the wall of cards, and closes the film.

const THEME: Theme = { bg: '#0A0A0B', ink: '#EDEDED', rule: 'rgba(237,237,237,0.13)', accent: '#A9A9AE' }

export const INTRO: CardMeta = {
  slug: 'intro',
  name: 'Everyone',
  label: 'TOKEN RAIN',
  caption: 'Every product has a model inside it now.',
  tag: '#EDEDED · PLAIN',
  swatch: ['#EDEDED'],
  theme: THEME,
}

export const OUTRO: CardMeta = {
  ...INTRO,
  slug: 'outro',
  name: 'Token Rain',
  label: 'B-SIDES',
  caption: 'token-rain-b-sides.vercel.app',
}

const INK = rgb('#EDEDED')

export function createPlain(world: World): CardScene {
  const kit = new Kit(world)
  kit.floor({ pattern: 'grid', line: '#EDEDED', lineAlpha: 0.06, shadow: '#000000', shadowAlpha: 0, glow: '#EDEDED', glowAlpha: 0.035 })
  const marks = kit.marks(360)
  const streaks = kit.streaks(360)
  const drops = makeDrops(world, {
    count: 104,
    seed: 2026,
    periods: [LOOP / 3, LOOP / 4, LOOP / 2],
    speed: [7.6, 10.2],
    length: [0.5, 1.6],
  })

  return {
    kit,
    update(t) {
      for (const drop of drops) {
        drawDrop(drop, t, streaks, marks, {
          color: INK,
          alpha: 0.32 + drop.tone * 0.5,
          width: 0.012 + drop.seed * drop.seed * 0.03,
          rippleAlpha: 0.5,
        })
      }
    },
  }
}
