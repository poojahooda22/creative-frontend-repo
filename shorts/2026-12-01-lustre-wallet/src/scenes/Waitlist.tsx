import type { ReactElement } from 'react'
import waitPicture from '../assets/scenes/wait.webp'
import { WAITLIST } from '../content.ts'
import { Scene } from '../story/Scene.tsx'
import type { SceneFlags } from '../story/useStory.ts'
import { Merge, PHONE_MERGE } from '../ui/marks.tsx'
import { Nav } from '../ui/Nav.tsx'
import '../styles/waitlist.css'

interface WaitlistProps {
  flags: SceneFlags
  onWaitlist: () => void
}

/**
 * Scene four: two phones on concrete, then the same picture seen only through the letters of one
 * giant word. The word is black type on a sheet of the page's colour, blended so that black lets
 * the picture through and the page colour hides it; sliding the word is then a plain transform.
 */
export function Waitlist({ flags, onWaitlist }: WaitlistProps): ReactElement {
  return (
    <Scene name="waitlist" label="The waitlist is open" flags={flags}>
      <div className="wait__frame">
        <img className="wait__picture" src={waitPicture} alt="" decoding="async" />
      </div>
      <Nav tone="dark" className="wait__nav" onWaitlist={onWaitlist} />
      <div className="sheet wait__sheet">
        <span className="wait__mark">
          <Merge shape={PHONE_MERGE} className="wait__mark-ghost" />
          <Merge shape={PHONE_MERGE} className="wait__mark-solid" />
        </span>
        <h2 className="wait__words">
          <span>{WAITLIST.small}</span>
          <span className="is-strong">{WAITLIST.big}</span>
        </h2>
      </div>
      <div className="word" aria-hidden="true">
        <div className="word__slide">
          <svg className="word__type" viewBox="0 0 3300 1000">
            <text x="37" y="730">{WAITLIST.big}</text>
          </svg>
        </div>
      </div>
      <Nav tone="light" className="word__nav" onWaitlist={onWaitlist} />
    </Scene>
  )
}
