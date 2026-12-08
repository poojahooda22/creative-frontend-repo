import { useEffect, useState } from 'react'
import type { CSSProperties, ReactElement, ReactNode } from 'react'
import clayHelper from '../assets/clay/helper.webp'
import clayInsight from '../assets/clay/insight.webp'
import clayPartners from '../assets/clay/partners.webp'
import clayStudio from '../assets/clay/studio.webp'
import peoplePicture from '../assets/scenes/people.webp'
import plannedPicture from '../assets/scenes/planned.webp'
import { BENTO } from '../content.ts'
import { Scene } from '../story/Scene.tsx'
import type { SceneFlags } from '../story/useStory.ts'
import type { Pace } from '../story/timing.ts'
import { Nav } from '../ui/Nav.tsx'
import { Phone } from '../ui/Phone.tsx'
import { PICTURES, ScenePicture } from '../ui/pictures.tsx'
import { WalletScreen } from '../ui/screens.tsx'
import '../styles/bento.css'

interface TileProps {
  name: string
  /** Its place in the order the tiles appear. */
  order: number
  picture?: string
  children: ReactNode
}

function Tile({ name, order, picture, children }: TileProps): ReactElement {
  return (
    <li className={`tile tile--${name}`} style={{ '--i': order } as CSSProperties}>
      {picture && <img className="tile__picture" src={picture} alt="" decoding="async" />}
      {children}
    </li>
  )
}

interface BentoProps {
  flags: SceneFlags
  /** Reduced motion: the tiles keep their first layout. */
  still: boolean
  pace: Pace
  onWaitlist: () => void
}

/** Scene three: seven tiles that change places between two layouts. */
export function Bento({ flags, still, pace, onWaitlist }: BentoProps): ReactElement {
  const { on } = flags
  const [layout, setLayout] = useState<'a' | 'b'>('a')

  // The outer columns trade a tall tile for a short one, back and forth, while the scene is up.
  useEffect(() => {
    if (!on || still) {
      setLayout('a')
      return
    }
    let moves = 0
    let timer = window.setTimeout(function flip() {
      setLayout((current) => (current === 'a' ? 'b' : 'a'))
      moves += 1
      if (pace.morphMoves === 0 || moves < pace.morphMoves) timer = window.setTimeout(flip, pace.morphEvery)
    }, pace.morphFirst)
    return () => window.clearTimeout(timer)
  }, [on, still, pace])

  return (
    <Scene name="bento" label="What the wallet does" flags={flags}>
      <div className="bento__under" />
      <Nav tone="light" onWaitlist={onWaitlist} />
      <div className="sheet">
        <ul className="bento" data-layout={layout}>
          <Tile name="partners" order={5} picture={clayPartners}>
            <p className="tile__words">
              <b className="tile__figure">{BENTO.partners.figure}</b>
              <b>{BENTO.partners.strong}</b>
              <span>{BENTO.partners.rest}</span>
            </p>
          </Tile>
          <Tile name="planned" order={1} picture={plannedPicture}>
            <p className="tile__words">
              <b>{BENTO.planned.strong}</b>
              <span>{BENTO.planned.light}</span>
            </p>
          </Tile>
          <Tile name="studio" order={4} picture={clayStudio}>
            <p className="tile__words">
              <span>{BENTO.studio.light}</span> <b>{BENTO.studio.strong}</b>
            </p>
          </Tile>
          <Tile name="phone" order={0}>
            <ScenePicture className="tile__wall" picture={PICTURES.tileWall} />
            <Phone className="tile__phone" label="The wallet screen of the Lustre app">
              <WalletScreen index={0} />
            </Phone>
          </Tile>
          <Tile name="helper" order={3} picture={clayHelper}>
            <p className="tile__words">
              <b>{BENTO.helper.strong}</b> <span>{BENTO.helper.light}</span>
            </p>
          </Tile>
          <Tile name="people" order={2} picture={peoplePicture}>
            <p className="tile__words">
              <b className="tile__figure">{BENTO.people.figure}</b>
              <span>
                {BENTO.people.light} <b>{BENTO.people.strong}</b>
              </span>
            </p>
          </Tile>
          <Tile name="insight" order={6} picture={clayInsight}>
            <p className="tile__words">
              <b>{BENTO.insight.strong}</b> <span>{BENTO.insight.light}</span>
            </p>
          </Tile>
        </ul>
      </div>
    </Scene>
  )
}
