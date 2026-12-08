// `?frame` shows the page the way the reference video shows its site: a panel of the same shape
// (1.4 to 1) floating on a pale backdrop, in a square picture. It is for recording a clip to post.
// `?frame` plays by itself; `?frame=scroll` leaves the scrolling to you.

import type { ReactElement } from 'react'
import './frame.css'

interface FrameProps {
  autoplay: boolean
}

export function Frame({ autoplay }: FrameProps): ReactElement {
  return (
    <div className="frame">
      <div className="frame__square">
        <iframe className="frame__site" src={autoplay ? './?tour' : './'} title="Lustre Wallet" />
      </div>
    </div>
  )
}
