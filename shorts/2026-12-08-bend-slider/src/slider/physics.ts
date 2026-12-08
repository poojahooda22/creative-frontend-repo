// The knob's motion: a spring that starts from wherever the knob is and with whatever speed it has,
// so any move can be grabbed and turned around; momentum projected from a flick; soft ends.
// Response and damping ratio are the two spring terms from Apple's "Designing Fluid Interfaces" (WWDC 2018).

export interface Spring {
  position: number
  velocity: number
  target: number
}

/** Advances the spring by dt seconds. response: seconds to reach the target; dampingRatio 1 settles without overshoot. */
export function stepSpring(spring: Spring, dt: number, response: number, dampingRatio = 1): void {
  const stiffness = (2 * Math.PI / response) ** 2
  const damping = (4 * Math.PI * dampingRatio) / response
  // Small fixed steps keep a stiff spring stable on a slow frame.
  const steps = Math.max(1, Math.ceil(dt * 240))
  const h = dt / steps
  for (let i = 0; i < steps; i++) {
    const acceleration = -stiffness * (spring.position - spring.target) - damping * spring.velocity
    spring.velocity += acceleration * h
    spring.position += spring.velocity * h
  }
}

export const atRest = (spring: Spring): boolean =>
  Math.abs(spring.position - spring.target) < 0.002 && Math.abs(spring.velocity) < 0.02

/**
 * How much further a flick carries, in the flick's own units: Apple's projection, the distance an
 * exponentially decelerating scroll covers. 0.992 sits between their scroll (0.998) and snappy (0.99) rates.
 */
export function project(velocityPerSecond: number, decelerationRate = 0.992): number {
  return ((velocityPerSecond / 1000) * decelerationRate) / (1 - decelerationRate)
}

/** Past an end, the knob follows less the further it is pulled, approaching `dimension` (Apple's rubber band). */
export function rubberBand(overshoot: number, dimension: number, constant = 0.55): number {
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot))
}

/** A raw value with soft ends at min and max. */
export function banded(raw: number, min: number, max: number, dimension = 4): number {
  if (raw > max) return max + rubberBand(raw - max, dimension)
  if (raw < min) return min - rubberBand(min - raw, dimension)
  return raw
}

/** Speed from the last 100 ms of positions; zero if the finger had stopped before it let go. */
export class VelocityTracker {
  private readonly samples: { time: number; value: number }[] = []

  reset(): void {
    this.samples.length = 0
  }

  add(time: number, value: number): void {
    this.samples.push({ time, value })
    while (this.samples.length > 2 && time - this.samples[0].time > 100) this.samples.shift()
  }

  /** Units per second at `now` (milliseconds, the clock of event.timeStamp). */
  velocity(now: number): number {
    const samples = this.samples
    if (samples.length < 2) return 0
    const last = samples[samples.length - 1]
    if (now - last.time > 60) return 0
    const first = samples[0]
    const seconds = (last.time - first.time) / 1000
    return seconds > 0 ? (last.value - first.value) / seconds : 0
  }
}
