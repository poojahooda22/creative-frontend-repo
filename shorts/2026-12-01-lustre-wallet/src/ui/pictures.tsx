// The large pictures, each saved at several widths (bake/pack.py, the responsive job) and offered to
// the browser as a srcset, so it downloads and decodes the size it draws: a phone a small one, a 4K
// screen one with a picture pixel for every screen pixel.
//
// `sizes` tells the browser how wide a picture is drawn before it has laid the page out. Each one
// restates the picture's width from its stylesheet in screen units, one branch for each way the
// unit is decided (story.css):
//   wide screens     u = min(100vw / 1400, 100vh / 1000); the scene pictures' pu = max(u, 100vw / 2400, 100vh / 1160)
//   upright screens  u = min(100vw / 390, 100vh / 640, max(1.3px, 100vw / 640))
// A branch only chooses between files, so one that is a little off costs a size step, never a
// broken picture.

import { useSyncExternalStore } from 'react'
import type { ImgHTMLAttributes, ReactElement, Ref } from 'react'

const FILES = import.meta.glob<string>('../assets/{scenes,hero}/*-*.webp', { eager: true, query: '?url', import: 'default' })

/** The stylesheets' boundary between the wide drawing and the upright one (base.css). */
const UPRIGHT = '(max-aspect-ratio: 1/1)'
/** Upright phones, as against tablets and square windows. */
const PHONE = '(max-aspect-ratio: 1/1) and (max-width: 599px)'

/**
 * The widest upright crop a phone is given: about two picture pixels for each of its screen's
 * pixels across the crop. A 3x phone can show little more than that, and a larger picture costs it
 * memory and time when it is first drawn: with the 2160 crop, a phone with its processor slowed 4
 * times dropped more frames as the wall rose (16 long frames in four replays, against 4).
 */
const PHONE_MAX = 1620

interface SizedSet {
  src: string
  srcSet: string
  sizes: string
}

export interface Picture extends SizedSet {
  /** The middle of a wide picture, for upright screens, which never see more of it (bake/pack.py UPRIGHT). */
  upright?: SizedSet
  /** The same crop in the widths a phone is given (up to PHONE_MAX). */
  phone?: SizedSet
}

/** The saved widths of one picture, as a srcset. `stem` is its path under src/assets without the width. */
function sizedSet(stem: string, sizes: readonly string[], maxWidth = Infinity): SizedSet {
  const widths = Object.entries(FILES)
    .map(([path, url]) => {
      const match = new RegExp(`/${stem}-(\\d+)\\.webp$`).exec(path)
      return match ? { width: Number(match[1]), url } : null
    })
    .filter((entry): entry is { width: number; url: string } => entry !== null && entry.width <= maxWidth)
    .sort((a, b) => a.width - b.width)
  if (widths.length === 0) throw new Error(`No saved widths of ${stem} up to ${maxWidth} in src/assets (bake/pack.py responsive)`)
  return {
    // For a browser without srcset: the middle width.
    src: widths[Math.floor((widths.length - 1) / 2)].url,
    srcSet: widths.map(({ width, url }) => `${url} ${width}w`).join(', '),
    sizes: sizes.join(', '),
  }
}

const round = (value: number): string => value.toFixed(0)

/**
 * Upright screens. A phone's unit is 100vw / 390 when it is under 507 px wide and no wider than
 * 39:64, otherwise 100vh / 640; a tablet's is close to 100vw / 640. `condition` limits all three to
 * upright screens, for a picture that is also drawn on wide ones.
 */
function uprightSizes(phoneUnits: number, tabletVw: number, condition?: string): string[] {
  const and = condition ? `${condition} and ` : ''
  return [
    `${and}(max-width: 507px) and (max-aspect-ratio: 39/64) ${round((phoneUnits / 390) * 100)}vw`,
    `${and}(max-width: 599px) ${round((phoneUnits / 640) * 100)}vh`,
    `${condition ? `${condition} ` : ''}${round(tabletVw)}vw`,
  ]
}

/** The upright crop of a wide picture: all its widths for a tablet, up to PHONE_MAX for a phone. */
function uprightCrop(stem: string, phoneUnits: number, tabletVw: number): Pick<Picture, 'upright' | 'phone'> {
  const sizes = uprightSizes(phoneUnits, tabletVw)
  return { upright: sizedSet(stem, sizes), phone: sizedSet(stem, sizes, PHONE_MAX) }
}

/** Wide screens: the scene pictures are 2400pu wide. pu is 100vw / 2400 from 12:5, u = 100vh / 1000
 *  from 7:5, u = 100vw / 1400 down to 35:29, and 100vh / 1160 below that. */
const WIDE_SCENE = ['(min-aspect-ratio: 12/5) 100vw', '(min-aspect-ratio: 7/5) 240vh', '(min-aspect-ratio: 35/29) 172vw', '207vh']

/** Wide screens: the hero's stills are 1400u wide. */
const WIDE_STILL = ['(min-aspect-ratio: 7/5) 140vh', '100vw']

export const PICTURES = {
  /** The wall of cubes (wall.css): upright, 864 of its 1920 units. */
  wall: { ...sizedSet('scenes/wall', WIDE_SCENE), ...uprightCrop('scenes/wall-upright', 864, 135) },
  /** The two phones on concrete (waitlist.css): upright, 911.7 of its 2026 units. */
  wait: { ...sizedSet('scenes/wait', WIDE_SCENE), ...uprightCrop('scenes/wait-upright', 912, 142) },
  /** The same wall in the phone tile (bento.css): 1800u wide; upright, 675 of its 1500 units. */
  tileWall: { ...sizedSet('scenes/wall', ['(min-aspect-ratio: 7/5) 180vh', '129vw']), ...uprightCrop('scenes/wall-upright', 675, 105) },
  /** The settled fan (hero.css): upright 560u on a phone, about 112vw on a tablet. */
  fan: sizedSet('hero/fan', [...uprightSizes(560, 112, UPRIGHT), ...WIDE_STILL]),
  /** The pair in the hero's corner: upright 321u. */
  corner: sizedSet('hero/corner', [...uprightSizes(321, 51, UPRIGHT), ...WIDE_STILL]),
  /** The cards hanging over the sign-up (mail.css): upright 600u. */
  hang: sizedSet('hero/hang', [...uprightSizes(600, 95, UPRIGHT), ...WIDE_STILL]),
} satisfies Record<string, Picture>

type Fit = 'wide' | 'upright' | 'phone'

function currentFit(): Fit {
  if (window.matchMedia(PHONE).matches) return 'phone'
  return window.matchMedia(UPRIGHT).matches ? 'upright' : 'wide'
}

function subscribe(onChange: () => void): () => void {
  const queries = [UPRIGHT, PHONE].map((query) => window.matchMedia(query))
  for (const query of queries) query.addEventListener('change', onChange)
  return () => {
    for (const query of queries) query.removeEventListener('change', onChange)
  }
}

/** Which drawing the screen gets, and whether it is a phone; follows the screen as it turns. */
function useFit(): Fit {
  return useSyncExternalStore(subscribe, currentFit)
}

function chosenSet(picture: Picture, fit: Fit): SizedSet {
  if (fit === 'phone' && picture.phone) return picture.phone
  if (fit !== 'wide' && picture.upright) return picture.upright
  return picture
}

interface ScenePictureProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'srcSet' | 'sizes' | 'alt'> {
  picture: Picture
  ref?: Ref<HTMLImageElement>
}

/**
 * A decorative picture from PICTURES. Upright screens get its upright crop, chosen here rather than
 * with <picture>: React builds an image before placing it in its <picture>, so a phone could start
 * on the wide file first. The stylesheets draw the crop in a box of the share of the picture it is,
 * so whichever file is showing, the same part of the picture is on screen.
 */
export function ScenePicture({ picture, ref, ...rest }: ScenePictureProps): ReactElement {
  const set = chosenSet(picture, useFit())
  // sizes and srcset before src: the browser picks a file as soon as src is set.
  return <img ref={ref} sizes={set.sizes} srcSet={set.srcSet} src={set.src} alt="" decoding="async" {...rest} />
}
