import { useEffect, useId, useLayoutEffect, useRef, type ReactElement } from 'react'
import { BendSliderController } from './controller'
import {
  GLOW_DISC_OFFSETS,
  GLOW_DISC_RADIUS,
  GLOW_DISC_STRENGTHS,
  GLOW_FADE_STOPS,
  GLOW_STOPS,
  KNOB_SCALE,
  LABEL_BASELINE,
  LABEL_SIZE,
  LABEL_VALUES,
  LAST_TICK,
  LINE_WIDTH,
  MAX,
  MIN,
  NUMBER_BASELINE,
  NUMBER_LEFT,
  NUMBER_SIZE,
  TICK_WIDTH,
  TOP_Y,
  UNIT_NAMES,
  VIEW,
  ZERO_Y,
  shownAt,
  yOf,
  type WeightUnit,
} from './geometry'
import './bend-slider.css'

export interface BendSliderProps {
  /** The accessible name, such as "Weight". */
  label: string
  /** The unit the numbers are shown in. Changing it keeps the knob where it is. */
  unit: WeightUnit
  /** Where the knob starts, in ticks (kilograms above the scale's foot). */
  initial: number
}

const TICKS = Array.from({ length: LAST_TICK + 1 }, (_, index) => index)

/**
 * A vertical weight slider. React draws the parts once; BendSliderController moves them every
 * frame. The drawing is hidden from assistive technology, which gets the slider role on the
 * transparent layer above it instead.
 */
export function BendSlider({ label, unit, initial }: BendSliderProps): ReactElement {
  const containerRef = useRef<HTMLDivElement>(null)
  const controllerRef = useRef<BendSliderController | null>(null)
  // The unit the controller starts in; later changes go through setUnit, so the knob keeps its place.
  const unitRef = useRef(unit)
  unitRef.current = unit
  // Gradient ids are page-wide, so each slider gets its own.
  const id = `bend${useId().replace(/[^a-zA-Z0-9]/g, '')}`

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const controller = new BendSliderController(container, initial, unitRef.current)
    controllerRef.current = controller
    return () => {
      controller.dispose()
      controllerRef.current = null
    }
  }, [initial])

  // Before paint, so the new numbers never show at full strength ahead of their fade.
  useLayoutEffect(() => {
    controllerRef.current?.setUnit(unit)
  }, [unit])

  return (
    <div ref={containerRef} className="bend-slider">
      <svg
        data-part="art"
        className="bend-slider__art"
        viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`}
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <radialGradient id={`${id}-glow`} data-part="glow-gradient">
            {GLOW_STOPS.map(([offset, alpha]) => (
              <stop key={offset} offset={offset} stopOpacity={alpha} />
            ))}
          </radialGradient>
          {/* The glow shows left of the line only, cut off sharply at it, and fades out where the line ends. */}
          <linearGradient id={`${id}-glow-fade`} gradientUnits="userSpaceOnUse" x1="0" y1={TOP_Y} x2="0" y2={ZERO_Y}>
            {GLOW_FADE_STOPS.map(([offset, strength]) => (
              <stop key={offset} offset={offset} stopColor="#fff" stopOpacity={strength} />
            ))}
          </linearGradient>
          <mask id={`${id}-glow-mask`} maskUnits="userSpaceOnUse" x={VIEW.x} y={TOP_Y} width={VIEW.width} height={ZERO_Y - TOP_Y}>
            <path data-part="glow-shape" fill={`url(#${id}-glow-fade)`} />
          </mask>
          <linearGradient id={`${id}-line`} gradientUnits="userSpaceOnUse" x1="0" y1={TOP_Y} x2="0" y2={ZERO_Y}>
            {[0, 1, 2, 3].map((index) => (
              <stop key={index} data-part="line-stop" offset={index / 3} />
            ))}
          </linearGradient>
          {/* Resting: a disc in the background's own tone, raised by a light shadow at the top left and a dark one at the bottom right. */}
          <radialGradient id={`${id}-rest-light`}>
            <stop offset="0.78" stopColor="#fff" stopOpacity="0.07" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${id}-rest-dark`}>
            <stop offset="0.8" stopColor="#000" stopOpacity="0.62" />
            <stop offset="1" stopColor="#000" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${id}-rest-face`} x1="0.2" y1="0.1" x2="0.8" y2="0.9">
            <stop offset="0" stopColor="#171718" />
            <stop offset="1" stopColor="#131314" />
          </linearGradient>
          {/* Held: a ring lit from the top left (its outer slope bright above, its inner slope bright below) round a dish. */}
          <radialGradient id={`${id}-held-shadow`}>
            <stop offset="0.72" stopColor="#000" stopOpacity="0.3" />
            <stop offset="1" stopColor="#000" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${id}-held-rim`} x1="0.2" y1="0.1" x2="0.8" y2="0.9">
            <stop offset="0" stopColor="#383838" />
            <stop offset="1" stopColor="#1c1c1c" />
          </linearGradient>
          <linearGradient id={`${id}-held-dish`} x1="0.2" y1="0.1" x2="0.8" y2="0.9">
            <stop offset="0" stopColor="#171718" />
            <stop offset="1" stopColor="#131314" />
          </linearGradient>
        </defs>

        <g mask={`url(#${id}-glow-mask)`}>
          {GLOW_DISC_OFFSETS.map((dy, index) => (
            <circle
              key={dy}
              data-part="glow-disc"
              r={GLOW_DISC_RADIUS}
              fill={`url(#${id}-glow)`}
              opacity={GLOW_DISC_STRENGTHS[index]}
            />
          ))}
        </g>

        <g>
          {TICKS.map((index) => (
            <line key={index} data-part="tick" y1={yOf(index)} y2={yOf(index)} strokeWidth={TICK_WIDTH} />
          ))}
        </g>

        <g>
          {LABEL_VALUES.map((value) => (
            <text
              key={value}
              data-part="label"
              className="bend-slider__label"
              textAnchor="end"
              y={LABEL_BASELINE}
              fontSize={LABEL_SIZE}
            >
              {shownAt(value, unit)}
            </text>
          ))}
        </g>

        <path
          data-part="line"
          fill="none"
          stroke={`url(#${id}-line)`}
          strokeWidth={LINE_WIDTH}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <g data-part="knob">
          <circle data-part="focus-ring" r={47 * KNOB_SCALE} fill="none" strokeWidth={2} opacity={0} />
          {/* The knob at the reference's size, scaled down as a whole. */}
          <g transform={`scale(${KNOB_SCALE})`}>
            <g data-part="knob-rest">
              <circle r={42} fill={`url(#${id}-rest-light)`} transform="translate(-2.5 -2.5)" />
              <circle r={41} fill={`url(#${id}-rest-dark)`} transform="translate(3 3.5)" />
              <circle r={33} fill={`url(#${id}-rest-face)`} />
            </g>
            <g data-part="knob-held">
              <circle r={44} fill={`url(#${id}-held-shadow)`} transform="translate(1.5 4)" />
              <circle r={38} fill={`url(#${id}-held-rim)`} />
              <circle r={32} fill="#2e2e2e" />
              <circle r={26.5} fill={`url(#${id}-held-dish)`} />
            </g>
            <path data-part="arrows" d="M0 -14.5L5.5 -4.5L-5.5 -4.5Z M0 14.5L5.5 4.5L-5.5 4.5Z" />
          </g>
        </g>

        <text data-part="number" className="bend-slider__number" x={NUMBER_LEFT} y={NUMBER_BASELINE} fontSize={NUMBER_SIZE}>
          <tspan data-part="number-value" />
          <tspan className="bend-slider__unit" dx={10} fontSize={NUMBER_SIZE * 0.28}>
            {unit}
          </tspan>
        </text>
      </svg>

      <div
        data-part="hit"
        className="bend-slider__hit"
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-orientation="vertical"
        aria-valuemin={shownAt(MIN, unit)}
        aria-valuemax={shownAt(MAX, unit)}
        aria-valuenow={shownAt(initial, unit)}
        aria-valuetext={`${shownAt(initial, unit)} ${UNIT_NAMES[unit]}`}
      />
    </div>
  )
}
