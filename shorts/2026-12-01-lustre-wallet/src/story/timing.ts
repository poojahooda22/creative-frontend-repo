// When things happen: the scroll positions of every curtain, and the delays of what runs by itself
// inside a scene. Scroll positions are in screens (one screen is one screen-height of scrolling).
// The numbers come from the reference video's timeline; see SHORT.md.

export type Span = readonly [start: number, end: number]

export const SCROLL = {
  /** The dark phone scene rises over the hero. */
  wall: [0, 1],
  /** The tile grid rises over the dark scene. */
  bento: [1.6, 2.6],
  /** A dark backdrop rises behind the tiles, */
  under: [3.4, 4.05],
  /** and the waitlist picture follows over them. */
  waitlist: [3.7, 4.4],
  /** The picture burns out to the page colour except inside the letters of the giant word, */
  zoom: [4.8, 4.95],
  /** the word slides left, */
  word: [4.95, 6.1],
  /** and the page colour closes over it as the sign-up scene arrives. */
  fade: [5.95, 6.1],
} as const satisfies Record<string, Span>

/** Total length of the story in screens. */
export const SCREENS = 6.6

/** Scroll positions at which a scene starts the things it does by itself. */
export const CUES = {
  wall: 0.45,
  bento: 1.7,
  waitlist: 3.85,
  mail: 5.95,
} as const

export type SceneName = 'hero' | 'wall' | 'bento' | 'waitlist' | 'mail'

/** Whether a scene can be seen at scroll position `s`. Hidden scenes are not painted or focusable. */
export function isLive(scene: SceneName, s: number): boolean {
  switch (scene) {
    case 'hero':
      return s < SCROLL.wall[1]
    case 'wall':
      return s > SCROLL.wall[0] && s < SCROLL.bento[1]
    case 'bento':
      return s > SCROLL.bento[0] && s < SCROLL.waitlist[1]
    case 'waitlist':
      return s > SCROLL.under[0] && s < SCROLL.fade[1]
    case 'mail':
      return s > SCROLL.fade[0]
  }
}

/**
 * Whether a scene is rendered at scroll position `s`. A scene with a curtain is rendered one
 * stretch early, still below the screen, so the browser has drawn it before its curtain rises.
 */
export function isShown(scene: SceneName, s: number): boolean {
  switch (scene) {
    case 'wall':
      return s < SCROLL.bento[1]
    case 'bento':
      return s > 0.05 && s < SCROLL.waitlist[1]
    case 'waitlist':
      return s > SCROLL.bento[0] && s < SCROLL.fade[1]
    case 'hero':
    case 'mail':
      return isLive(scene, s)
  }
}

/** Delays, in milliseconds, of the things that run by themselves once a scene has its cue. */
export interface Pace {
  carouselFirst: number
  carouselEvery: number
  /** Where the carousel goes, one stop per move, in cards from the first (a stop can lie between two cards). */
  carouselStops: readonly number[]
  /** Whether it starts over after its last stop or rests there. */
  carouselLoops: boolean
  /** How long one move takes, in milliseconds, and how it eases. */
  carouselGlide: number
  carouselEase: string
  morphFirst: number
  morphEvery: number
  /** How many times the tiles trade places before they rest. Zero means they keep going. */
  morphMoves: number
  typeAfter: number
}

/** For a visitor: unhurried, and the carousel and the tiles keep going. */
export const SITE_PACE: Pace = {
  carouselFirst: 1500,
  carouselEvery: 2600,
  carouselStops: [1, 2, 1, 0],
  carouselLoops: true,
  carouselGlide: 900,
  carouselEase: 'cubic-bezier(0.23, 1, 0.32, 1)',
  morphFirst: 1100,
  morphEvery: 2600,
  morphMoves: 0,
  typeAfter: 1500,
}

/** For the auto-play: the reference video's own beats. */
export const TOUR_PACE: Pace = {
  // One long glide past the second card to the third, as the reference does it: 17% of the way
  // after 0.3 s, 54% after 0.5 s, 81% after 0.9 s, and still easing when the tiles arrive. The
  // curve and the length are a fit to those measurements.
  carouselFirst: 1450,
  carouselEvery: 0,
  carouselStops: [1.8],
  carouselLoops: false,
  carouselGlide: 1600,
  carouselEase: 'cubic-bezier(0.4, 0.1, 0.05, 1)',
  morphFirst: 1300,
  morphEvery: 1000,
  morphMoves: 2,
  typeAfter: 2600,
}

/** The auto-play: scroll position against seconds, with how each stretch eases. Seconds count
 *  from the moment the hero starts to build, which is 0.1 s into the reference video. */
export const TOUR: readonly { at: number; to: number; s: number; ease: string }[] = [
  { at: 2.55, to: 3.55, s: SCROLL.wall[1], ease: 'power3.out' },
  { at: 3.55, to: 5.35, s: SCROLL.bento[0], ease: 'none' },
  { at: 5.35, to: 6.15, s: SCROLL.bento[1], ease: 'power3.out' },
  { at: 6.15, to: 8.52, s: SCROLL.under[0], ease: 'none' },
  { at: 8.52, to: 9.5, s: SCROLL.waitlist[1], ease: 'power2.out' },
  { at: 9.5, to: 9.8, s: SCROLL.zoom[0], ease: 'none' },
  { at: 9.8, to: 9.9, s: SCROLL.zoom[1], ease: 'none' },
  // The word holds for a beat after the cut, then the scroll carries it off.
  { at: 9.9, to: 10.1, s: 5.0, ease: 'none' },
  { at: 10.1, to: 10.95, s: SCROLL.word[1], ease: 'none' },
  { at: 10.95, to: 11.5, s: SCREENS, ease: 'power2.out' },
]
