// The Investments > Stocks "Performance" chart, traced from the design's 2x render (scratch tools:
// candles by colour run, each average's dots by colour at the dots' shared x positions). Units are px
// from the chart's own top-left: the card's left edge, 60 px below the card's top.

export interface Candle {
  /** Centre x and body width. */
  x: number
  w: number
  high: number
  low: number
  top: number
  bottom: number
  trend: 'up' | 'down'
}

export const CANDLES: readonly Candle[] = [
  { x: 73.75, w: 7.5, high: 112.5, low: 141, top: 125, bottom: 138, trend: 'up' },
  { x: 90, w: 8, high: 54, low: 105, top: 78.5, bottom: 104, trend: 'down' },
  { x: 106.25, w: 7.5, high: 109, low: 140.5, top: 109, bottom: 126.5, trend: 'down' },
  { x: 122.5, w: 8, high: 105, low: 137.5, top: 124.5, bottom: 127.5, trend: 'down' },
  { x: 138.75, w: 7.5, high: 112.5, low: 153, top: 115.5, bottom: 144.5, trend: 'up' },
  { x: 155, w: 8, high: 92, low: 127, top: 95, bottom: 114.5, trend: 'up' },
  { x: 171.25, w: 7.5, high: 48.5, low: 92.5, top: 55.5, bottom: 85, trend: 'up' },
  { x: 187.5, w: 8, high: 30, low: 79, top: 35.5, bottom: 77, trend: 'down' },
  { x: 203.5, w: 8, high: 50.5, low: 80.5, top: 74.5, bottom: 77.5, trend: 'up' },
  { x: 219, w: 9, high: 45.5, low: 94.5, top: 55, bottom: 81.5, trend: 'down' },
  { x: 235.5, w: 9, high: 86, low: 165, top: 86, bottom: 157, trend: 'down' },
  { x: 251.5, w: 9, high: 143, low: 157, top: 143.5, bottom: 153, trend: 'down' },
  { x: 268, w: 9, high: 57.5, low: 154, top: 59.5, bottom: 154, trend: 'up' },
  { x: 284, w: 9, high: 59.5, low: 126.5, top: 64, bottom: 115, trend: 'down' },
  { x: 300.25, w: 9.5, high: 72, low: 124, top: 83, bottom: 106.5, trend: 'up' },
  { x: 316.5, w: 9, high: 43, low: 101.5, top: 49, bottom: 91.5, trend: 'up' },
  { x: 332.75, w: 9.5, high: 22.5, low: 52, top: 37.5, bottom: 44, trend: 'down' },
  { x: 348.25, w: 7.5, high: 50.5, low: 121.5, top: 50.5, bottom: 94, trend: 'down' },
  { x: 364.5, w: 8, high: 104.5, low: 142, top: 104.5, bottom: 135.5, trend: 'down' },
  { x: 380.75, w: 7.5, high: 116, low: 142.5, top: 129, bottom: 142, trend: 'down' },
  { x: 397, w: 8, high: 143.5, low: 173.5, top: 152.5, bottom: 159.5, trend: 'down' },
  { x: 413.25, w: 7.5, high: 119.5, low: 161.5, top: 137.5, bottom: 161, trend: 'up' },
  { x: 429.5, w: 8, high: 126.5, low: 161, top: 130.5, bottom: 160.5, trend: 'down' },
  { x: 445.5, w: 8, high: 143.5, low: 166.5, top: 151.5, bottom: 162, trend: 'up' },
  { x: 462, w: 8, high: 94.5, low: 149, top: 111.5, bottom: 148, trend: 'up' },
  { x: 478, w: 8, high: 107, low: 125, top: 111.5, bottom: 125, trend: 'down' },
  { x: 494.25, w: 7.5, high: 102.5, low: 169.5, top: 118.5, bottom: 168.5, trend: 'down' },
  { x: 510, w: 9, high: 162.5, low: 194, top: 164.5, bottom: 189, trend: 'down' },
  { x: 526, w: 9, high: 220.5, low: 260.5, top: 223, bottom: 246, trend: 'down' },
  { x: 542.25, w: 9.5, high: 229.5, low: 254, top: 240.5, bottom: 254, trend: 'down' },
  { x: 558.5, w: 9, high: 233.5, low: 268, top: 249, bottom: 252, trend: 'up' },
  { x: 574.75, w: 9.5, high: 215, low: 253, top: 217, bottom: 236, trend: 'up' },
  { x: 591, w: 9, high: 198, low: 233.5, top: 215, bottom: 227.5, trend: 'down' },
  { x: 607.25, w: 9.5, high: 220, low: 248, top: 223.5, bottom: 235, trend: 'down' },
  { x: 623.5, w: 9, high: 216, low: 281, top: 234.5, bottom: 280, trend: 'down' },
  { x: 639, w: 8, high: 279.5, low: 300.5, top: 282.5, bottom: 284.5, trend: 'down' },
  { x: 655.25, w: 7.5, high: 262.5, low: 286.5, top: 271, bottom: 274.5, trend: 'down' },
  { x: 671.5, w: 8, high: 244.5, low: 286.5, top: 246, bottom: 279.5, trend: 'up' },
  { x: 687.75, w: 7.5, high: 236, low: 267, top: 243.5, bottom: 246.5, trend: 'up' },
  { x: 704, w: 8, high: 189, low: 241.5, top: 200.5, bottom: 241.5, trend: 'up' },
  { x: 720, w: 8, high: 169.5, low: 174.5, top: 171, bottom: 173, trend: 'down' },
  { x: 736.25, w: 7.5, high: 149.5, low: 170.5, top: 152, bottom: 169.5, trend: 'up' },
  { x: 752.5, w: 8, high: 93, low: 163.5, top: 102, bottom: 153, trend: 'up' },
]

/** Where every average has a dot; each line runs through its own dots. */
export const DOT_X: readonly number[] = [74, 90.25, 106.5, 122.5, 138.5, 155, 171, 187, 203.5, 219.5, 235.5, 251.5, 268, 284, 300, 316, 332.5, 348.5, 364.75, 381, 397, 413.25, 429.5, 445.5, 461.5, 478, 494, 510, 526.25, 542.5, 558.5, 574.75, 591, 607, 623, 639.5, 655.5, 671.5, 688, 704, 720, 736.25, 752.5, 768.5]

export const AVERAGES: readonly { id: string; line: string; dot: string; y: readonly number[] }[] = [
  { id: 'blue', line: '#3d4689', dot: '#a4bcfd', y: [210.25, 218.25, 221.75, 224.5, 227.25, 233.25, 242.75, 252.5, 262.75, 269.75, 257.75, 248.6, 241.75, 233.75, 233.75, 251.8, 276.75, 269.75, 265.75, 254.25, 232.25, 210.5, 199.75, 196.5, 202.5, 209.25, 203.25, 191.25, 173.25, 145.25, 119.75, 112.25, 110.25, 112.75, 107.25, 100.25, 86.75, 83.25, 81.25, 96.75, 113.75, 139.25, 166, 215.25] },
  { id: 'green', line: '#4b8d68', dot: '#7cffb2', y: [143.25, 161.25, 177.75, 194, 206.75, 221.75, 230.25, 237.25, 243.75, 248.5, 245.25, 240.5, 247, 248.25, 251.75, 256.25, 257.75, 255.75, 250.75, 241, 222.8, 204.5, 234.75, 231.25, 218.5, 220.75, 208.25, 195.75, 184.75, 173.75, 164.75, 157.75, 151.25, 130.3, 126.25, 110.25, 99.75, 96.75, 96.75, 102, 107.25, 112.5, 125, 151] },
  { id: 'yellow', line: '#8b7b3f', dot: '#fddd60', y: [133, 143.2, 149.25, 156.25, 161.75, 166.25, 173.25, 180, 183.75, 188.5, 194.25, 200.75, 212.5, 221.25, 229.25, 239, 244, 246.5, 246.75, 246.25, 244.25, 242.75, 241, 239.75, 240, 238.5, 235.5, 225, 217.25, 208.75, 204.25, 201.5, 193, 187, 177.25, 165.25, 153.75, 146.25, 140, 137.75, 135.75, 135.25, 138, 145.75] },
  { id: 'red', line: '#8d444a', dot: '#ff6e76', y: [109.25, 115.25, 133.5, 125.5, 129.25, 135.25, 145.25, 153.75, 158.25, 164.75, 170.25, 174.75, 182, 186.75, 191.75, 196.25, 201.25, 205.25, 205.75, 206.75, 210.75, 215.75, 219.75, 224.5, 228.75, 232.75, 232.25, 229.75, 228.4, 221.75, 217.75, 214.25, 220.2, 207.25, 202, 195.75, 188.25, 182.75, 177.25, 173.25, 171.75, 171.75, 170.25, 174.25] },
]
