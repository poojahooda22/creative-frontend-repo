import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactElement } from 'react'
import { Bento } from '../scenes/Bento.tsx'
import { Hero } from '../scenes/Hero.tsx'
import { Mail } from '../scenes/Mail.tsx'
import { Waitlist } from '../scenes/Waitlist.tsx'
import { Wall } from '../scenes/Wall.tsx'
import { SITE_PACE, TOUR_PACE } from './timing.ts'
import { useStory } from './useStory.ts'
import '../styles/story.css'

interface StoryProps {
  /** Auto-play: the page scrolls itself through the scenes at the reference video's pace. */
  tour: boolean
}

export function Story({ tour }: StoryProps): ReactElement {
  const rootRef = useRef<HTMLElement>(null)
  const { state, isStatic, startTour, goToEnd } = useStory(rootRef, tour)
  const pace = tour ? TOUR_PACE : SITE_PACE
  const [heroStarted, setHeroStarted] = useState(false)

  const onHeroStarted = useCallback(() => {
    setHeroStarted(true)
    if (tour) startTour()
  }, [tour, startTour])

  // Once the hero is under way, the pictures of the later scenes are decoded one after another, in
  // the order they will be needed. Painting a large picture for the first time while its curtain
  // is rising would cost a long frame; decoded ahead, it costs none.
  useEffect(() => {
    const root = rootRef.current
    if (!heroStarted || !root) return
    let cancelled = false
    const pictures = [...root.querySelectorAll<HTMLImageElement>('.scene:not(.scene--hero) img')]
    void (async () => {
      for (const picture of pictures) {
        if (cancelled) return
        // A picture that cannot be decoded early is not an error here: this is only a head start,
        // and the element still loads and shows its picture in the normal way.
        await picture.decode().catch(() => undefined)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [heroStarted])
  return (
    <main className={isStatic ? 'story story--static' : 'story'} ref={rootRef}>
      <div className="stage">
        <Hero live={state.hero.live} still={isStatic} onStarted={onHeroStarted} onWaitlist={goToEnd} />
        <Wall flags={state.wall} still={isStatic} pace={pace} onWaitlist={goToEnd} />
        <Bento flags={state.bento} still={isStatic} pace={pace} onWaitlist={goToEnd} />
        <Waitlist flags={state.waitlist} onWaitlist={goToEnd} />
        <Mail flags={state.mail} still={isStatic} pace={pace} onWaitlist={goToEnd} />
      </div>
    </main>
  )
}
