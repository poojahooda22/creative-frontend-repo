// The three app screens. Each sizes itself from its own width (cqw), so the wallet screen works in
// the phone on the wall and in the small tile, and the other two can be photographed for Blender.

import type { CSSProperties, ReactElement } from 'react'
import inesFace from '../assets/people/ines.webp'
import kaiFace from '../assets/people/kai.webp'
import marisolFace from '../assets/people/marisol.webp'
import miraFace from '../assets/people/mira.webp'
import tobiFace from '../assets/people/tobi.webp'
import { ACTIVITY_SCREEN, BALANCE_SCREEN, CAROUSEL, WALLET_SCREEN } from '../content.ts'
import { CardFace } from './CardFace.tsx'
import { ArrowDown, ArrowRight, ArrowUp, Chevron, Dots, MergeArt, PlusRing, Target } from './marks.tsx'
import './screens.css'

function StatusBar({ time }: { time: string }): ReactElement {
  return (
    <div className="status">
      <span className="status__time">{time}</span>
      <span className="status__island" />
      <span className="status__icons">
        <i className="status__signal" />
        <i className="status__wifi" />
        <i className="status__battery" />
      </span>
    </div>
  )
}

/** Portraits of the people the screens name (free stock photographs; see SHORT.md for credits). */
const FACES: Readonly<Record<string, string | undefined>> = {
  Ines: inesFace,
  Kai: kaiFace,
  Marisol: marisolFace,
  Mira: miraFace,
  Tobi: tobiFace,
}

/** A person's portrait, or their initial on a colour when the screens have no portrait of them. */
function Avatar({ name, tone }: { name: string; tone: string }): ReactElement {
  const face = FACES[name]
  if (face) return <img className="avatar avatar--photo" src={face} alt="" />
  return <span className={`avatar avatar--${tone}`}>{name.charAt(0)}</span>
}

interface WalletScreenProps {
  /** Which card of the carousel is in front. A value between two cards rests between them. */
  index: number
  /** False until the scene has arrived: the cards wait off to the right. */
  entered?: boolean
  /** How long the carousel takes to reach a new index, in milliseconds, and how it eases. */
  glide?: number
  ease?: string
}

export function WalletScreen({ index, entered = true, glide, ease }: WalletScreenProps): ReactElement {
  // Once the carousel moves by itself its glide applies and the row no longer waits for the first card's drop.
  const rail = { '--index': index, ...(glide === undefined ? {} : { '--glide': `${glide}ms`, '--rail-delay': '0ms' }), ...(ease === undefined ? {} : { '--glide-ease': ease }) }
  return (
    <div className="screen wallet" data-entered={entered}>
      <div className="screen__sheet">
        <div className="wallet__top" />
        <StatusBar time={ACTIVITY_SCREEN.time} />
        <div className="wallet__actions">
          <span className="pill">
            <ArrowUp className="pill__icon" />
            {WALLET_SCREEN.send}
          </span>
          <span className="pill">
            <ArrowDown className="pill__icon" />
            {WALLET_SCREEN.receive}
          </span>
          <span className="pill pill--round">
            <Dots className="pill__icon" />
          </span>
        </div>
        <div className="wallet__cards" style={rail as CSSProperties}>
          {CAROUSEL.map((kind) => (
            <CardFace key={kind} kind={kind} />
          ))}
        </div>
        <p className="wallet__heading">{WALLET_SCREEN.heading}</p>
        <div className="wallet__people">
          <span className="chip chip--round">
            <PlusRing className="chip__icon" />
          </span>
          {WALLET_SCREEN.people.map((person) => (
            <span className="chip" key={person.name}>
              <Avatar name={person.name} tone={person.tone} />
              {person.name}
            </span>
          ))}
        </div>
        <span className="wallet__rule" />
        <span className="wallet__glow" />
        <MergeArt className="wallet__merge" />
      </div>
    </div>
  )
}

export function ActivityScreen(): ReactElement {
  const screen = ACTIVITY_SCREEN
  return (
    <div className="screen activity">
      <div className="screen__sheet">
        <StatusBar time={screen.time} />
        <p className="activity__heading">
          {screen.heading}
          <ArrowRight className="activity__arrow" />
        </p>
        <div className="activity__stats">
          <p>
            <b>{screen.average.figure}</b>
            <span>{screen.average.label}</span>
          </p>
          <p>
            <b>{screen.change.figure}</b>
            <span>{screen.change.label}</span>
          </p>
          <span className="activity__range">
            {screen.range}
            <Chevron className="activity__chevron" />
          </span>
        </div>
        <div className="activity__bars">
          {screen.bars.map((height, day) => (
            <span key={day} style={{ '--h': height } as CSSProperties}>
              <i />
              <em>{screen.days[day]}</em>
            </span>
          ))}
        </div>
        <p className="activity__heading activity__heading--planned">
          {screen.plannedHeading}
          <ArrowRight className="activity__arrow" />
        </p>
        <div className="activity__planned">
          <span className="chip chip--round">
            <Target className="chip__icon" />
          </span>
          {screen.planned.map((item) => (
            <span className="plan" key={item.name}>
              <i className={`plan__mark plan__mark--${item.tone} plan__mark--${item.mark}`} />
              <span>
                <b>{item.name}</b>
                <em>{item.price}</em>
              </span>
            </span>
          ))}
        </div>
        <p className="activity__heading activity__heading--list">
          {screen.listHeading}
          <ArrowRight className="activity__arrow" />
          <span className="activity__range">
            {screen.date}
            <Chevron className="activity__chevron" />
          </span>
        </p>
        <div className="activity__rows">
          {screen.rows.map((row) => (
            <p key={row.name}>
              <Avatar name={row.name} tone={row.tone} />
              <span>
                <b>{row.name}</b>
                <em>{row.note}</em>
              </span>
              <strong>{row.amount}</strong>
            </p>
          ))}
        </div>
      </div>
    </div>
  )
}

export function BalanceScreen(): ReactElement {
  const screen = BALANCE_SCREEN
  return (
    <div className="screen balance">
      <div className="screen__sheet">
        <StatusBar time={screen.time} />
        <div className="balance__hello">
          <Avatar name="Mira" tone="rose" />
          <p>
            <span>{screen.greeting[0]}</span>
            <b>{screen.greeting[1]}</b>
          </p>
          <span className="balance__tools">
            <i />
            <i />
            <i />
          </span>
        </div>
        <p className="balance__label">{screen.label}</p>
        <p className="balance__figure">{screen.balance}</p>
        <div className="balance__actions">
          <span className="pill">
            <ArrowUp className="pill__icon" />
            {screen.send}
          </span>
          <span className="pill">
            <ArrowDown className="pill__icon" />
            {screen.receive}
          </span>
          <span className="pill pill--round">
            <Dots className="pill__icon" />
          </span>
        </div>
        <div className="balance__card">
          <span>{screen.digits}</span>
        </div>
      </div>
    </div>
  )
}
