// The drawn marks of the page: the asterisk, the merge mark in its three uses, and the small icons.
// They are drawn here, not taken from an icon set, because the merge mark is the page's own motif
// and the others have to match its weight.

import { useId } from 'react'
import type { CSSProperties, ReactElement } from 'react'

interface MarkProps {
  className?: string
  style?: CSSProperties
}

/** An id that is safe inside url(#...) and unique for each copy of a mark on the page. */
function useMarkId(prefix: string): string {
  return `${prefix}${useId().replace(/[^a-zA-Z0-9]/g, '')}`
}

/** A six-armed asterisk. Its line weight follows `--weight` (default 1.6 on a 24 unit grid). */
/** The page's asterisk. Every one carries the `asterisk` class, which turns it as the page scrolls (base.css). */
export function Asterisk({ className, style }: MarkProps): ReactElement {
  return (
    <svg className={['asterisk', className].filter(Boolean).join(' ')} style={style} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeLinecap="round" style={{ strokeWidth: 'var(--weight, 1.6)' }}>
        <line x1="12" y1="2.5" x2="12" y2="21.5" />
        <line x1="3.8" y1="7.25" x2="20.2" y2="16.75" />
        <line x1="3.8" y1="16.75" x2="20.2" y2="7.25" />
      </g>
    </svg>
  )
}

export interface MergeShape {
  /** Thickness of an arm where it ends. */
  arm: number
  /** Half the width of the stem. */
  half: number
  /** Radius of the turn on the outside of the bend. */
  outer: number
  /** Radius of the turn on the inside of the bend. */
  inner: number
  /** How far an arm reaches from the centre line. */
  reach: number
  /** Length from the outside of the arms to the end of the stem. */
  length: number
}

/** The left half of the merge mark, arms up and stem down, with the centre line on x = 0. */
export function mergeHalf(shape: MergeShape): string {
  const { arm, half, outer, inner, reach, length } = shape
  return [
    `M ${-reach} 0`,
    `H ${-outer}`,
    `A ${outer} ${outer} 0 0 1 0 ${outer}`,
    `V ${length}`,
    `H ${-half}`,
    `V ${arm + inner}`,
    `A ${inner} ${inner} 0 0 0 ${-half - inner} ${arm}`,
    `H ${-reach}`,
    'Z',
  ].join(' ')
}

/** Proportions measured from the reference: the coloured mark on the phone and the grey ones on the wall. */
export const PHONE_MERGE: MergeShape = { arm: 70, half: 36, outer: 92, inner: 200, reach: 236, length: 272 }
const ICON_MERGE: MergeShape = { arm: 22, half: 10, outer: 40, inner: 30, reach: 62, length: 62 }

export interface ArrowShape {
  /** Thickness of a barb where it ends. */
  arm: number
  /** Half the width of the shaft. */
  half: number
  /** How far a barb reaches from the centre line. */
  reach: number
  /** Length of the level part of a barb's upper edge, from its end inwards. */
  flat: number
  /** How far below the top of the barbs their upper edge meets the shaft. */
  notch: number
  /** How far the underside of a barb drops on its way in to the tip. */
  drop: number
  /** Length of the blunt tip below the point where the two undersides meet the shaft. */
  tip: number
  /** Length of the shaft above the barbs. */
  above: number
}

/**
 * The left half of the arrow mark: a shaft running down to a blunt tip, with a barb that ends
 * level and sweeps down and in to the shaft, leaving a sharp notch above it. The top of the barbs
 * is y = 0 and the centre line is x = 0.
 */
export function arrowHalf(shape: ArrowShape): string {
  const { arm, half, reach, flat, notch, drop, tip, above } = shape
  const turn = reach - flat
  return [
    `M ${-reach} 0`,
    `H ${-turn}`,
    `A ${turn - half} ${notch} 0 0 1 ${-half} ${notch}`,
    `V ${-above}`,
    'H 0',
    `V ${arm + drop + tip}`,
    `H ${-half}`,
    `V ${arm + drop}`,
    `A ${reach - half} ${drop} 0 0 0 ${-reach} ${arm}`,
    'Z',
  ].join(' ')
}

/** Measured on the reference, in sheet units: the grey arrows that stand either side of the phone. */
export const WALL_ARROW: ArrowShape = { arm: 50, half: 23.5, reach: 178, flat: 75, notch: 63, drop: 106, tip: 6, above: 200 }

interface ArrowProps extends MarkProps {
  shape: ArrowShape
}

/** The arrow mark in one colour (`currentColor`). */
export function Arrow({ shape, className, style }: ArrowProps): ReactElement {
  const half = arrowHalf(shape)
  return (
    <svg
      className={className}
      style={style}
      viewBox={`${-shape.reach} ${-shape.above} ${shape.reach * 2} ${shape.above + shape.arm + shape.drop + shape.tip}`}
      fill="currentColor"
      aria-hidden="true"
    >
      <path d={half} />
      <path d={half} transform="scale(-1 1)" />
    </svg>
  )
}

interface MergeProps extends MarkProps {
  shape: MergeShape
}

/** The merge mark in one colour (`currentColor`). */
export function Merge({ shape, className, style }: MergeProps): ReactElement {
  const half = mergeHalf(shape)
  return (
    <svg
      className={className}
      style={style}
      viewBox={`${-shape.reach} 0 ${shape.reach * 2} ${shape.length}`}
      fill="currentColor"
      aria-hidden="true"
    >
      <path d={half} />
      <path d={half} transform="scale(-1 1)" />
    </svg>
  )
}

/** The coloured merge mark at the foot of the wallet screen: a blue arm and a red arm into one stem. */
export function MergeArt({ className, style }: MarkProps): ReactElement {
  const half = mergeHalf(PHONE_MERGE)
  const { reach, length } = PHONE_MERGE
  const id = useMarkId('merge')
  return (
    <svg className={className} style={style} viewBox={`${-reach} 0 ${reach * 2} ${length}`} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-blue`} x1={-reach} y1="0" x2="0" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#2f6df7" />
          <stop offset="0.3" stopColor="#1f49e4" />
          <stop offset="0.62" stopColor="#1b3ad0" />
          <stop offset="0.62" stopColor="#5a48e6" />
          <stop offset="0.86" stopColor="#3a34d2" />
          <stop offset="0.86" stopColor="#1f49e4" />
          <stop offset="1" stopColor="#2a63f2" />
        </linearGradient>
        {/* The right arm is the left one mirrored, so its colours are placed in the left arm's coordinates. */}
        <linearGradient id={`${id}-red`} x1={-reach} y1="0" x2="0" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#e9a08c" />
          <stop offset="0.14" stopColor="#f3b08f" />
          <stop offset="0.14" stopColor="#ff8a2a" />
          <stop offset="0.3" stopColor="#ff6a1c" />
          <stop offset="0.3" stopColor="#f02a12" />
          <stop offset="0.78" stopColor="#e3130c" />
          <stop offset="1" stopColor="#ff5a14" />
        </linearGradient>
        <linearGradient id={`${id}-stem`} x1="0" y1={length * 0.45} x2="0" y2={length} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ff5a14" stopOpacity="0" />
          <stop offset="0.5" stopColor="#ff8a1e" />
          <stop offset="1" stopColor="#ffc22e" />
        </linearGradient>
        <clipPath id={`${id}-right`}>
          <path d={half} transform="scale(-1 1)" />
        </clipPath>
      </defs>
      <path d={half} fill={`url(#${id}-blue)`} />
      <path d={half} transform="scale(-1 1)" fill={`url(#${id}-red)`} />
      <rect x="0" y="0" width={PHONE_MERGE.half} height={length} fill={`url(#${id}-stem)`} clipPath={`url(#${id}-right)`} />
      <g fill="#eaf1ff">
        {[0, 1, 2].flatMap((row) =>
          [0, 1, 2].map((column) => (
            <circle key={`${row}-${column}`} cx={-reach + 22 + column * 20} cy={14 + row * 19} r="3.6" />
          )),
        )}
      </g>
    </svg>
  )
}

/** The brand mark: the merge mark, small. */
export function BrandMark({ className, style }: MarkProps): ReactElement {
  return <Merge shape={ICON_MERGE} className={className} style={style} />
}

/** The scroll hint in the hero: a fine fading line that runs into a small merge mark. */
export function DownMark({ className, style }: MarkProps): ReactElement {
  const half = mergeHalf(ICON_MERGE)
  const id = useMarkId('down')
  return (
    <svg className={className} style={style} viewBox="-62 -150 124 212" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="-150" x2="0" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="currentColor" stopOpacity="0" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0.55" />
        </linearGradient>
      </defs>
      <rect x="-3.5" y="-150" width="7" height="176" fill={`url(#${id})`} />
      <g fill="currentColor">
        <path d={half} />
        <path d={half} transform="scale(-1 1)" />
      </g>
    </svg>
  )
}

export function ArrowUp({ className }: MarkProps): ReactElement {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20V5M5.5 11.5 12 5l6.5 6.5" />
    </svg>
  )
}

export function ArrowDown({ className }: MarkProps): ReactElement {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 4v15M5.5 12.5 12 19l6.5-6.5" />
    </svg>
  )
}

export function ArrowRight({ className }: MarkProps): ReactElement {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 12h15M12.5 5.5 19 12l-6.5 6.5" />
    </svg>
  )
}

export function Chevron({ className }: MarkProps): ReactElement {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
  )
}

export function Dots({ className }: MarkProps): ReactElement {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <rect x="6" y="8" width="2.2" height="8" rx="1.1" />
      <rect x="10.9" y="8" width="2.2" height="8" rx="1.1" />
      <rect x="15.8" y="8" width="2.2" height="8" rx="1.1" />
    </svg>
  )
}

export function PlusRing({ className }: MarkProps): ReactElement {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="8.2" />
      <path d="M12 8.6v6.8M8.6 12h6.8" />
    </svg>
  )
}

export function Target({ className }: MarkProps): ReactElement {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <circle cx="12" cy="12" r="8.2" />
      <circle cx="12" cy="12" r="2.6" />
    </svg>
  )
}

export function Contactless({ className }: MarkProps): ReactElement {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
      <path d="M7.5 9.2c1.1 1.7 1.1 3.9 0 5.6M11 7c2 3 2 7 0 10M14.6 4.8c2.9 4.4 2.9 10 0 14.4" />
    </svg>
  )
}

/** Where the lines of the chip's contact plate run: three pads on each short side, the outer two
    rounded where they meet the open middle. Measured on the chips of the clay-card reference: the
    rounded pads reach 0.385 of the plate's width in, the middle ones 0.24. */
const CHIP_LINES =
  'M0 26H27A14 14 0 0 0 41 12V0M0 52H27A14 14 0 0 1 41 66V78M25.5 26V52' +
  'M106 26H79A14 14 0 0 1 65 12V0M106 52H79A14 14 0 0 0 65 66V78M80.5 26V52'

/** A card's chip, its contact plate in pale champagne metal, the size and shape a real card's is. */
export function Chip({ className }: MarkProps): ReactElement {
  const id = useMarkId('chip')
  return (
    <svg className={className} viewBox="0 0 106 78" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-metal`} x1="0" y1="0" x2="106" y2="78" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ebe4d8" />
          <stop offset="0.42" stopColor="#c8c0b3" />
          <stop offset="0.6" stopColor="#e2dace" />
          <stop offset="1" stopColor="#b7afa2" />
        </linearGradient>
        <clipPath id={`${id}-plate`}>
          <rect width="106" height="78" rx="13" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}-plate)`}>
        <rect width="106" height="78" fill={`url(#${id}-metal)`} />
        <path d={CHIP_LINES} fill="none" stroke="#968f83" strokeWidth="2.4" />
      </g>
      <rect x="0.6" y="0.6" width="104.8" height="76.8" rx="12.4" fill="none" stroke="#8a8377" strokeOpacity="0.45" strokeWidth="1.2" />
    </svg>
  )
}

/** Mastercard's symbol, as the clay-card reference prints it: two equal circles whose centres are
    0.62 of a diameter apart (the 28 px overlap measured on the reference's 70 px circles agrees), in
    Mastercard's red, yellow and the orange where they cross. It is Mastercard's trademark. */
export function MastercardMark({ className }: MarkProps): ReactElement {
  return (
    <svg className={className} viewBox="0 0 1000 617.6" aria-hidden="true">
      <circle cx="308.8" cy="308.8" r="308.8" fill="#eb001b" />
      <circle cx="691.2" cy="308.8" r="308.8" fill="#f79e1b" />
      <path d="M500 66.4A308.8 308.8 0 0 1 500 551.2A308.8 308.8 0 0 1 500 66.4Z" fill="#ff5f00" />
    </svg>
  )
}

/** The three small pattern icons of the hero's feature row. */
export function FeatureIcon({ kind, className }: MarkProps & { kind: 'spark' | 'wheel' | 'steps' }): ReactElement {
  if (kind === 'spark') {
    return (
      <svg className={className} viewBox="0 0 48 48" aria-hidden="true">
        <path d="M2 46V26A20 20 0 0 1 22 46Z" fill="#23263a" />
        <path d="M2 46h20A20 20 0 0 0 2 26Z" fill="#8b90a8" opacity="0.55" />
        <path d="M30 6c1.6 9 5 12.4 14 14-9 1.6-12.4 5-14 14-1.6-9-5-12.4-14-14 9-1.6 12.4-5 14-14Z" fill="#c9cddc" />
      </svg>
    )
  }
  if (kind === 'wheel') {
    return (
      <svg className={className} viewBox="0 0 48 48" aria-hidden="true">
        <path d="M24 24V4A20 20 0 0 0 4 24Z" fill="#23263a" />
        <path d="M24 24h20A20 20 0 0 0 24 4Z" fill="#c9cddc" />
        <path d="M24 24v20A20 20 0 0 0 44 24Z" fill="#23263a" />
        <path d="M24 24H4a20 20 0 0 0 20 20Z" fill="#8b90a8" opacity="0.7" />
        <circle cx="24" cy="24" r="6" fill="#f8f9fd" />
      </svg>
    )
  }
  return (
    <svg className={className} viewBox="0 0 48 48" aria-hidden="true">
      <path d="M4 44V4l20 20Z" fill="#23263a" />
      <path d="M4 44h40L24 24Z" fill="#8b90a8" opacity="0.7" />
      <path d="M24 44h20L34 34Z" fill="#23263a" />
      <path d="M14 34l10-10 10 10-10 10Z" fill="#c9cddc" />
    </svg>
  )
}
