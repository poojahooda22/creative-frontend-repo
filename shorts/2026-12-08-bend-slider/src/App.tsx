import type { ReactElement } from 'react'
import { BendSlider } from './slider/BendSlider'

export default function App(): ReactElement {
  return (
    <main className="page">
      <h1 className="visually-hidden">Bend Slider, a weight picker</h1>
      <BendSlider label="Weight" unit="lbs" unitName="pounds" initial={18} />
      <p className="hint">
        <span className="hint__desk">Drag the knob, scroll, or use the arrow keys</span>
        <span className="hint__touch">Drag the knob</span>
      </p>
    </main>
  )
}
