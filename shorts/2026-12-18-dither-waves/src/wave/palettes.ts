// Each card's wave colours, from the wave's front to its tail, after the three palettes of the reference
// film: warm into violet for the flight, red into yellow for the release, mint into violet for the call.
import type { Rgb } from './field'

function rgb(hex: string): Rgb {
  const n = Number.parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export const PALETTES = {
  flight: ['#ffb347', '#ff6a3d', '#ff3d7f', '#d946ef', '#8b5cf6', '#4f6bff'].map(rgb),
  deploy: ['#ff3b5c', '#ff6b2c', '#ff9f1c', '#ffd23f'].map(rgb),
  call: ['#34e3a4', '#22d3ee', '#3b82f6', '#8b5cf6'].map(rgb),
} as const satisfies Record<string, readonly Rgb[]>
