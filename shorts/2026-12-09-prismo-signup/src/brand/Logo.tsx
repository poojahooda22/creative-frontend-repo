// Prismo's mark: five spectrum bands, each laid over the last, measured from the reference
// (34 x 26 px; red, orange, yellow, cyan, violet). The red band carries the round left side.
const WIDTH = 34
const HEIGHT = 26

const BANDS = [
  { x: 0, rx: 13, fill: '#bd382f' },
  { x: 7.6, rx: 7, fill: '#ee5b2c' },
  { x: 13.6, rx: 3, fill: '#dcba27' },
  { x: 21.2, rx: 2, fill: '#25c3dd' },
  { x: 28.9, rx: 1.5, fill: '#685eb4' },
] as const

/** One band: an elliptical cap on the left and a straight edge at the mark's right side. */
function bandPath(x: number, rx: number): string {
  const ry = HEIGHT / 2
  return `M${WIDTH} 0H${x + rx}A${rx} ${ry} 0 0 0 ${x + rx} ${HEIGHT}H${WIDTH}Z`
}

interface LogoMarkProps {
  className?: string
}

export function LogoMark({ className }: LogoMarkProps) {
  return (
    <svg className={className} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} width={WIDTH} height={HEIGHT} aria-hidden="true" focusable="false">
      {BANDS.map((band) => (
        <path key={band.fill} d={bandPath(band.x, band.rx)} fill={band.fill} />
      ))}
    </svg>
  )
}
