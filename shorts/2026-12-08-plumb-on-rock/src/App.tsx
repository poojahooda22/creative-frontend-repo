import { ArrowLeft, BatteryFull, WifiHigh } from '@phosphor-icons/react'
import { useState, type ReactElement } from 'react'
import { BendSlider } from './slider/BendSlider'
import type { WeightUnit } from './slider/geometry'

const STEPS = 6
const DONE = 3 // weight is the third question of six
const UNITS: readonly WeightUnit[] = ['kg', 'lb']

/**
 * One iPhone screen, 393 by 852 points: the onboarding step that asks for your weight. Back and
 * progress at the top, the question, the bend slider standing on the screen itself with no card
 * behind it, and the step's one action at the bottom. It is photographed by check/screen.mjs and
 * laid on the phone in Blender.
 */
export default function App(): ReactElement {
  const [unit, setUnit] = useState<WeightUnit>('kg')
  return (
    <main className="screen">
      <header className="status" aria-hidden="true">
        <span className="status__time">9:41</span>
        <span className="status__island">
          <span className="status__lens" />
        </span>
        <span className="status__icons">
          {/* The phone's own signal bars: four rising bars, as iOS draws them. */}
          <span className="bars">
            <span />
            <span />
            <span />
            <span />
          </span>
          <WifiHigh size={18} weight="bold" />
          <BatteryFull size={26} weight="fill" />
        </span>
      </header>

      <button type="button" className="back" aria-label="Back">
        <ArrowLeft size={20} />
      </button>
      <ol className="steps" aria-label={`Step ${DONE} of ${STEPS}`}>
        {Array.from({ length: STEPS }, (_, step) => (
          <li key={step} className={step < DONE ? 'steps__step steps__step--done' : 'steps__step'} />
        ))}
      </ol>

      <h1 className="title">What's your weight?</h1>
      <p className="lede">It sets the starting point for your calorie plan.</p>

      {/* One slider for both units: switching changes the numbers, the knob keeps its place. */}
      <div className="units" role="radiogroup" aria-label="Units" data-unit={unit}>
        <span className="units__thumb" aria-hidden="true" />
        {UNITS.map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={unit === option}
            className="units__option"
            onClick={() => setUnit(option)}
          >
            {option}
          </button>
        ))}
      </div>
      <BendSlider label="Weight" unit={unit} initial={18} />

      <button type="button" className="continue">
        Continue
      </button>
      <span className="home-indicator" aria-hidden="true" />
    </main>
  )
}
