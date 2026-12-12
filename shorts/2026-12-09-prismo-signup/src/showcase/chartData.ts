// The session on the chart card: 84 candles traced from the reference chart, one by one
// (colour, body, wicks, volume), then stated in prices on our own axis. Slots the reference
// hides behind its BUY and SELL tags were rebuilt from their neighbours.

export interface Candle {
  open: number
  high: number
  low: number
  close: number
  /** 0 to 1, share of the volume pane's height. */
  volume: number
}

export interface Session {
  candles: Candle[]
  /** Simple moving averages of the closes (20 and 9), warmed up so both lines start at the left edge. */
  slow: number[]
  fast: number[]
}

/** The price axis, shared with the chart card: label rows 26.5 px apart, 3 points per row. */
export const AXIS = { topPrice: 2294, priceStep: 3, topY: 76, rowGap: 26.5 } as const
export const VOLUME_PANE = 55

export const priceToY = (price: number): number => AXIS.topY + ((AXIS.topPrice - price) / AXIS.priceStep) * AXIS.rowGap
const yToPrice = (y: number): number => AXIS.topPrice - ((y - AXIS.topY) / AXIS.rowGap) * AXIS.priceStep

// [up, high, bodyTop, bodyBottom, low, volume height] per candle, in the card's px (y grows downward).
const TRACE: ReadonlyArray<readonly [boolean, number, number, number, number, number]> = [
  [false, 110.2, 111.2, 117.1, 119.1, 5.9], [false, 109.9, 113.3, 115.0, 118.4, 5.9], [false, 115.2, 116.2, 123.2, 124.5, 14.4], [false, 116.7, 118.4, 132.0, 134.6, 9.3],
  [true, 125.8, 126.9, 132.0, 133.3, 7.6], [true, 119.6, 121.8, 126.9, 129.8, 11.0], [true, 118.0, 120.1, 121.8, 123.5, 11.0], [false, 116.7, 121.8, 123.5, 128.6, 11.0],
  [false, 114.0, 116.7, 128.6, 130.0, 9.3], [true, 103.7, 104.8, 128.6, 129.7, 19.5], [false, 99.7, 104.8, 113.3, 115.9, 16.1], [true, 95.1, 96.3, 113.3, 115.4, 14.4],
  [true, 93.8, 95.0, 102.8, 104.4, 11.0], [true, 87.8, 92.1, 93.8, 98.0, 11.0], [false, 88.3, 90.1, 96.6, 98.4, 53.5], [false, 85.3, 87.8, 99.7, 102.0, 17.8],
  [false, 98.4, 99.7, 101.4, 103.5, 14.4], [false, 101.4, 106.5, 108.2, 113.3, 11.0], [false, 111.8, 114.2, 115.8, 117.2, 11.0], [false, 109.7, 112.2, 122.1, 123.3, 9.3],
  [false, 115.0, 118.4, 120.1, 123.5, 7.6], [true, 114.4, 116.7, 123.5, 126.0, 5.9], [false, 114.6, 116.7, 118.4, 121.1, 9.3], [true, 109.9, 113.3, 115.0, 118.4, 7.6],
  [false, 108.2, 115.8, 117.5, 125.2, 9.3], [false, 114.2, 116.7, 123.4, 126.3, 11.0], [false, 118.3, 121.3, 125.7, 128.3, 7.6], [false, 122.9, 124.0, 129.7, 131.7, 11.0],
  [false, 125.3, 127.8, 132.8, 133.9, 14.4], [false, 123.5, 125.2, 142.2, 143.9, 11.0], [false, 125.2, 138.8, 140.5, 154.1, 11.0], [false, 142.2, 147.3, 149.0, 154.1, 12.7],
  [true, 131.0, 133.7, 154.1, 156.7, 17.8], [false, 131.0, 133.7, 143.9, 145.3, 24.6], [false, 142.2, 143.9, 147.3, 148.9, 11.0], [true, 136.1, 138.8, 147.3, 150.2, 19.5],
  [false, 138.8, 143.0, 144.7, 149.0, 12.7], [false, 138.8, 144.7, 146.4, 152.4, 39.9], [false, 147.1, 149.0, 152.4, 154.5, 21.2], [true, 96.6, 98.0, 152.4, 153.2, 36.5],
  [true, 60.7, 62.4, 98.0, 99.6, 29.7], [false, 62.4, 68.3, 70.0, 75.9, 24.6], [false, 75.9, 103.1, 104.8, 132.0, 28.0], [false, 73.7, 75.9, 132.0, 134.3, 43.3],
  [true, 106.5, 109.9, 132.0, 134.8, 14.4], [true, 103.2, 105.7, 107.4, 110.1, 14.4], [true, 93.7, 96.3, 104.8, 106.5, 14.4], [false, 96.3, 109.1, 110.8, 123.5, 12.7],
  [true, 111.6, 115.8, 117.5, 121.8, 17.8], [true, 111.6, 116.7, 118.4, 123.5, 14.4], [false, 110.4, 111.6, 120.1, 121.6, 12.7], [false, 117.5, 118.4, 123.5, 124.3, 17.8],
  [false, 121.9, 122.7, 127.7, 130.4, 11.0], [false, 124.0, 125.6, 133.3, 134.9, 9.3], [false, 128.8, 131.3, 136.1, 139.0, 14.4], [false, 134.3, 135.7, 140.2, 142.8, 16.1],
  [false, 137.8, 139.7, 144.7, 147.5, 16.1], [false, 140.0, 142.2, 150.7, 152.4, 9.3], [true, 141.9, 143.9, 150.7, 153.7, 11.0], [false, 141.2, 143.9, 149.0, 151.3, 29.7],
  [false, 143.9, 146.4, 148.1, 150.7, 17.8], [true, 147.8, 149.0, 150.7, 153.2, 12.7], [false, 147.0, 149.0, 162.5, 165.0, 21.2], [true, 140.7, 142.2, 162.5, 163.8, 17.8],
  [false, 139.6, 142.2, 169.3, 172.3, 19.5], [false, 142.2, 154.9, 156.6, 169.3, 12.7], [true, 162.5, 165.1, 166.8, 169.3, 9.3], [false, 161.2, 162.5, 176.1, 178.0, 14.4],
  [false, 174.5, 176.1, 191.4, 192.3, 22.9], [true, 178.6, 179.5, 191.4, 192.8, 7.6], [true, 176.4, 177.8, 179.5, 181.8, 11.0], [true, 170.0, 172.9, 182.7, 185.6, 9.3],
  [true, 174.5, 176.1, 177.8, 179.1, 9.3], [false, 176.5, 177.8, 194.8, 196.0, 11.0], [true, 185.1, 186.3, 194.8, 197.0, 7.6], [true, 180.1, 182.9, 186.3, 188.9, 9.3],
  [true, 169.3, 176.1, 177.8, 184.6, 7.6], [false, 167.6, 170.2, 171.9, 172.9, 5.9], [true, 163.0, 165.8, 173.7, 176.1, 5.9], [true, 163.0, 164.2, 172.7, 175.2, 11.0],
  [true, 160.9, 163.3, 169.3, 172.2, 7.6], [false, 159.6, 162.5, 165.9, 168.3, 14.4], [false, 165.9, 171.0, 172.7, 177.8, 14.4], [true, 160.8, 168.5, 170.2, 177.8, 7.6],
]

const WARM_UP = 20

function movingAverage(closes: number[], period: number): number[] {
  return closes.map((_, i) => {
    const window = closes.slice(Math.max(0, i - period + 1), i + 1)
    return window.reduce((sum, value) => sum + value, 0) / window.length
  })
}

/** The traced session in prices, with its two moving averages. */
export function makeSession(): Session {
  const candles: Candle[] = TRACE.map(([up, high, top, bottom, low, volume]) => ({
    open: yToPrice(up ? bottom : top),
    close: yToPrice(up ? top : bottom),
    high: yToPrice(high),
    low: yToPrice(low),
    volume: volume / VOLUME_PANE,
  }))
  // Warm-up closes before the first candle drift down into it, so the averages start level with the price.
  const first = candles[0].close
  const warm = Array.from({ length: WARM_UP }, (_, i) => first + 0.9 - (i / WARM_UP) * 0.6 + Math.sin(i * 1.7) * 0.25)
  const closes = [...warm, ...candles.map((c) => c.close)]
  return {
    candles,
    slow: movingAverage(closes, 20).slice(WARM_UP),
    fast: movingAverage(closes, 9).slice(WARM_UP),
  }
}
