// The airplane: the "flight" glyph from Google's Material Icons (Apache License 2.0), the same slim
// airliner as the reference: a thin fuselage, long swept wings with square tips and a small swept tail.
// At 48 px the plane itself spans 38 x 40 px, as the reference's does.
import type { SVGProps } from 'react'

export function PlaneIcon(props: Omit<SVGProps<SVGSVGElement>, 'children'>) {
  return (
    <svg viewBox="0 0 24 24" width={48} height={48} fill="currentColor" aria-hidden="true" {...props}>
      <path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" />
    </svg>
  )
}
