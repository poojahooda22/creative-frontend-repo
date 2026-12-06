import { useEffect, useState } from 'react'
import type { ReactElement } from 'react'
import wallPicture from '../assets/scenes/wall.webp'
import { WALL } from '../content.ts'
import { Scene } from '../story/Scene.tsx'
import type { SceneFlags } from '../story/useStory.ts'
import type { Pace } from '../story/timing.ts'
import { Arrow, Asterisk, WALL_ARROW } from '../ui/marks.tsx'
import { Nav } from '../ui/Nav.tsx'
import { Phone } from '../ui/Phone.tsx'
import { WalletScreen } from '../ui/screens.tsx'
import '../styles/wall.css'

interface WallProps {
  flags: SceneFlags
  /** Reduced motion: the carousel stays on its first card. */
  still: boolean
  pace: Pace
  onWaitlist: () => void
}

/** Scene two: the phone standing against a wall of dark cubes, with the app's wallet screen on it. */
export function Wall({ flags, still, pace, onWaitlist }: WallProps): ReactElement {
  const { on } = flags
  const [card, setCard] = useState(0)
  // The cards arrive at the stylesheet's own pace; the carousel's glide applies from its first move.
  const [moved, setMoved] = useState(false)

  // Once the scene has its cue the carousel moves by itself, from stop to stop.
  useEffect(() => {
    if (!on || still) {
      setCard(0)
      setMoved(false)
      return
    }
    let next = 0
    let timer = 0
    const move = () => {
      setCard(pace.carouselStops[next])
      setMoved(true)
      next += 1
      if (next === pace.carouselStops.length) {
        if (!pace.carouselLoops) return
        next = 0
      }
      timer = window.setTimeout(move, pace.carouselEvery)
    }
    timer = window.setTimeout(move, pace.carouselFirst)
    return () => window.clearTimeout(timer)
  }, [on, still, pace])

  return (
    <Scene name="wall" label="Inside the app" flags={flags}>
      <img className="wall__picture" src={wallPicture} alt="" decoding="async" />
      <Nav tone="dark" onWaitlist={onWaitlist} />
      <div className="sheet">
        <Arrow shape={WALL_ARROW} className="wall__mark wall__mark--left" />
        <Arrow shape={WALL_ARROW} className="wall__mark wall__mark--right" />
        <Phone className="wall__phone" label="The Lustre app: three wallet cards and a row of people to send money to">
          <WalletScreen index={card} entered={on} glide={moved ? pace.carouselGlide : undefined} ease={moved ? pace.carouselEase : undefined} />
        </Phone>
        <h2 className="wall__words wall__words--left">
          {WALL.left.map((line, index) => (
            <span className={index === WALL.left.length - 1 ? 'is-strong' : undefined} key={line}>
              {line}
            </span>
          ))}
        </h2>
        <p className="wall__words wall__words--right">
          <Asterisk className="wall__star" />
          {WALL.right.map((line, index) => (
            <span className={index === WALL.right.length - 1 ? 'is-strong' : 'is-faint'} key={line}>
              {line}
            </span>
          ))}
        </p>
      </div>
    </Scene>
  )
}
