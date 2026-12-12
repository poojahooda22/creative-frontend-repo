// The design's NVDA chart, traced from its export (777 x 300 px, measured from the plot's top-left).
// Each candle: [trend, body top, body bottom, wick top, wick bottom]; candle i is centred at
// CANDLE_X0 + i * CANDLE_PITCH. Each volume bar: [trend, top]; bars stand on VOLUME_FLOOR.

export type Move = 'up' | 'down'
export type CandleRow = readonly [Move, number, number, number, number]
export type VolumeRow = readonly [Move, number]

export const CANDLE_X0 = 2.174
export const CANDLE_PITCH = 11.0673
export const VOLUME_X0 = 0.291
export const VOLUME_PITCH = 9.1812
export const VOLUME_FLOOR = 298.5

export const TRACED_CANDLES: readonly CandleRow[] = [
  ['down', 90.0, 97.0, 87.0, 99.0], ['up', 96.0, 97.0, 92.0, 110.5], ['down', 96.0, 111.0, 90.5, 112.0], ['down', 110.5, 132.5, 103.0, 133.5],
  ['up', 123.0, 132.5, 118.5, 134.5], ['up', 115.5, 123.0, 112.0, 131.5], ['up', 108.5, 116.0, 105.5, 116.0], ['down', 108.5, 126.0, 108.5, 126.5],
  ['up', 89.0, 126.0, 84.0, 184.5], ['down', 88.5, 101.0, 78.0, 104.0], ['up', 75.5, 101.0, 69.0, 104.0], ['down', 75.5, 79.5, 69.0, 84.0],
  ['up', 63.5, 79.5, 62.0, 95.0], ['down', 63.5, 82.5, 63.5, 82.5], ['down', 82.0, 85.0, 77.0, 88.5], ['down', 85.0, 102.0, 84.5, 102.0],
  ['down', 102.0, 106.5, 98.5, 120.0], ['down', 106.0, 119.0, 99.0, 123.0], ['up', 108.0, 119.0, 100.0, 127.5], ['down', 108.0, 110.5, 102.0, 128.0],
  ['up', 93.5, 110.5, 91.0, 110.5], ['down', 93.5, 120.0, 81.0, 120.0], ['down', 119.5, 121.0, 118.5, 149.5], ['down', 121.0, 125.0, 113.0, 130.0],
  ['up', 119.5, 125.0, 111.5, 134.0], ['down', 119.5, 146.5, 119.5, 151.0], ['down', 146.0, 165.0, 143.5, 174.0], ['up', 134.0, 165.0, 132.5, 187.5],
  ['down', 134.5, 150.0, 134.5, 171.0], ['down', 150.0, 154.5, 136.0, 178.5], ['up', 141.5, 154.5, 139.5, 166.5], ['down', 141.5, 157.5, 140.0, 199.0],
  ['down', 157.5, 162.5, 157.5, 191.0], ['up', 79.5, 162.5, 61.5, 166.5], ['up', 24.0, 79.0, 24.0, 79.0], ['down', 24.0, 44.0, 17.0, 51.5],
  ['down', 43.5, 131.0, 34.0, 141.5], ['up', 93.0, 131.0, 86.5, 162.0], ['up', 88.0, 93.5, 84.0, 109.0], ['up', 76.5, 88.0, 68.0, 94.5],
  ['down', 76.5, 119.0, 72.5, 120.5], ['up', 100.0, 119.0, 100.0, 129.0], ['down', 100.0, 111.0, 99.5, 126.5], ['down', 111.0, 118.0, 104.0, 124.0],
  ['down', 117.5, 118.5, 116.5, 150.5], ['down', 118.0, 128.0, 118.0, 139.0], ['up', 120.0, 128.0, 99.0, 128.0], ['down', 120.0, 146.5, 116.0, 147.0],
  ['down', 146.0, 161.0, 139.5, 164.5], ['up', 149.0, 161.0, 144.5, 168.0], ['down', 149.0, 159.5, 146.5, 168.5], ['up', 156.5, 159.5, 150.5, 168.0],
  ['down', 156.5, 179.0, 153.0, 182.5], ['up', 146.5, 179.0, 140.5, 193.0], ['down', 146.5, 190.0, 134.5, 199.5], ['up', 178.0, 190.0, 178.0, 192.5],
  ['down', 178.0, 200.0, 174.5, 214.5], ['down', 200.0, 222.0, 183.5, 226.0], ['up', 205.5, 222.0, 200.0, 236.5], ['up', 201.5, 206.0, 201.5, 206.0],
  ['up', 201.0, 202.0, 186.0, 209.5], ['down', 201.0, 228.0, 201.0, 237.0], ['up', 214.0, 228.0, 214.0, 228.0], ['up', 211.0, 214.5, 205.5, 221.0],
  ['up', 188.0, 211.0, 178.5, 211.0], ['down', 188.0, 194.0, 186.0, 199.0], ['up', 179.5, 194.0, 177.0, 195.5], ['up', 178.0, 179.5, 165.0, 179.5],
  ['down', 178.0, 184.0, 178.0, 197.0], ['down', 183.5, 202.5, 180.5, 206.0], ['up', 176.0, 202.5, 176.0, 202.5],
]

export const TRACED_VOLUME: readonly VolumeRow[] = [
  ['down', 291.5], ['up', 291.5], ['down', 291.0], ['up', 278.5], ['down', 286.0], ['down', 287.5], ['down', 284.0], ['down', 282.5],
  ['up', 283.5], ['down', 284.5], ['down', 270.0], ['up', 274.5], ['up', 278.5], ['up', 282.5], ['down', 282.5], ['up', 218.0],
  ['down', 271.5], ['up', 278.5], ['down', 283.5], ['up', 281.5], ['down', 286.0], ['down', 287.5], ['down', 290.5], ['down', 285.5],
  ['down', 288.5], ['up', 286.5], ['down', 282.5], ['up', 287.5], ['down', 284.5], ['down', 279.0], ['down', 284.5], ['up', 282.0],
  ['down', 280.0], ['down', 272.0], ['up', 261.0], ['down', 282.5], ['down', 270.5], ['up', 281.0], ['down', 240.0], ['down', 268.5],
  ['up', 243.0], ['up', 255.5], ['down', 262.0], ['down', 257.5], ['up', 235.0], ['up', 277.0], ['up', 278.0], ['down', 277.0],
  ['up', 279.5], ['down', 273.5], ['down', 278.0], ['down', 279.5], ['down', 273.5], ['up', 284.0], ['down', 285.0], ['down', 277.0],
  ['up', 274.5], ['down', 276.0], ['up', 285.5], ['down', 284.0], ['up', 254.0], ['down', 272.0], ['up', 281.5], ['down', 268.5],
  ['down', 271.5], ['up', 271.0], ['up', 281.5], ['up', 286.0], ['down', 276.5], ['up', 264.5], ['up', 287.5], ['up', 282.0],
  ['down', 286.0], ['up', 286.0], ['up', 283.5], ['down', 288.5], ['down', 287.0], ['up', 287.5], ['down', 289.5], ['down', 291.0],
  ['up', 282.0], ['down', 288.5], ['up', 277.5], ['up', 279.0], ['down', 289.0],
]

/** The tags the design pins to two candles: a buy under candle 22, a sell over candle 46. */
export const SIGNALS = [
  { kind: 'buy', candle: 22 },
  { kind: 'sell', candle: 46 },
] as const

// Past the traced window the chart continues with demo candles, so a wider card shows a longer day
// instead of an empty right side. They come from a seeded random walk: the same on every load.

/** Mulberry32: a small seeded generator, so the demo series never changes between loads. */
function seeded(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Candle bodies and wicks stay inside the band the traced candles use, drifting back toward its middle.
 * The traced candles average a 17 px body and 14 px of wick, and 21 px volume bars; the walk matches those. */
const BAND_TOP = 30
const BAND_BOTTOM = 230
const BAND_MIDDLE = 140

function continueCandles(from: CandleRow, count: number): CandleRow[] {
  const random = seeded(2026)
  const rows: CandleRow[] = []
  let close = from[0] === 'up' ? from[1] : from[2]
  for (let i = 0; i < count; i += 1) {
    const open = close
    const size = random() * (6 + random() * 34) + (random() < 0.08 ? 30 + random() * 30 : 0)
    const swing = (random() < 0.5 ? -1 : 1) * size
    close = Math.min(BAND_BOTTOM - 8, Math.max(BAND_TOP + 8, open + swing + (BAND_MIDDLE - open) * 0.05))
    const top = Math.min(open, close)
    const bottom = Math.max(Math.max(open, close), top + 1)
    const high = Math.max(BAND_TOP, top - random() * random() * 28)
    const low = Math.min(BAND_BOTTOM, bottom + random() * random() * 28)
    // A lower y is a higher price, so a close above the open on screen is a rise.
    const round = (n: number) => Math.round(n * 2) / 2
    rows.push([close < open ? 'up' : 'down', round(top), round(bottom), round(high), round(low)])
  }
  return rows
}

function continueVolume(count: number): VolumeRow[] {
  const random = seeded(1443)
  const rows: VolumeRow[] = []
  for (let i = 0; i < count; i += 1) {
    const spike = random() < 0.1 ? 24 + random() * 40 : 0
    const height = 6 + random() * random() * 30 + spike
    rows.push([random() < 0.5 ? 'up' : 'down', Math.round((VOLUME_FLOOR - height) * 2) / 2])
  }
  return rows
}

/** Enough for a 2,400 px plot; the chart draws only what fits its width. */
const MAX_WIDTH = 2400

export const CANDLES: readonly CandleRow[] = [
  ...TRACED_CANDLES,
  ...continueCandles(TRACED_CANDLES[TRACED_CANDLES.length - 1], Math.ceil(MAX_WIDTH / CANDLE_PITCH) - TRACED_CANDLES.length + 1),
]

export const VOLUME: readonly VolumeRow[] = [
  ...TRACED_VOLUME,
  ...continueVolume(Math.ceil(MAX_WIDTH / VOLUME_PITCH) - TRACED_VOLUME.length + 1),
]
