import type { ReactElement } from 'react'
import clayBars from '../assets/clay/bars.webp'
import clayBlocks from '../assets/clay/blocks.webp'
import clayBlush from '../assets/clay/blush.webp'
import clayCubes from '../assets/clay/cubes.webp'
import clayRing from '../assets/clay/ring.webp'
import claySheets from '../assets/clay/sheets.webp'
import { CARDS } from '../content.ts'
import type { CardKind } from '../content.ts'
import { Asterisk, BrandMark, Chip, Contactless, MastercardMark } from './marks.tsx'
import './card.css'

interface CardFaceProps {
  kind: CardKind
  className?: string
}

/** Numbers as the cards print them. The cards' type has a plain zero, so each zero gets its slash here. */
function Digits({ text }: { text: string }): ReactElement {
  return (
    <>
      {text.split(/(0)/).map((part, index) =>
        part === '0' ? (
          <i className="card__zero" key={index}>
            0
          </i>
        ) : (
          part
        ),
      )}
    </>
  )
}

/** A run of plain tiles: `count` empty cells that the stylesheet places and colours by position. */
function Cells({ count }: { count: number }): ReactElement {
  return (
    <>
      {Array.from({ length: count }, (_, index) => (
        <i key={index} />
      ))}
    </>
  )
}

/**
 * The printed face of one wallet card. It sizes itself from its own width, so the same face works
 * in the phone, in a tile and as the picture Blender wraps on the 3D cards.
 */
export function CardFace({ kind, className }: CardFaceProps): ReactElement {
  const card = CARDS[kind]
  const holder = (
    <p className="card__holder">
      <b>{card.holder}&rsquo;s</b>
      <span>Wallet</span>
    </p>
  )
  // Every card carries a chip where a real card has it, moved only as far as each face's picture
  // needs (card.css).
  const chip = <Chip className="card__chip" />
  const strip = (
    <p className="card__strip">
      <span className="card__masked">
        <Cells count={4} />
      </span>
      <b>
        <Digits text={card.digits[1]} />
      </b>
      {kind === 'blocks' && <Contactless className="card__wave" />}
    </p>
  )
  return (
    <div
      className={['card', `card--${kind}`, className].filter(Boolean).join(' ')}
      role="img"
      aria-label={`${card.holder}'s wallet card ending ${card.digits[1]}`}
    >
      <div className="card__face">
        {kind === 'bars' && (
          <>
            <img className="card__art" src={clayBars} alt="" />
            {chip}
            {holder}
            <p className="card__digits">
              <span>
                <Digits text={card.digits[0]} />
              </span>
              <b>
                <Digits text={card.digits[1]} />
              </b>
            </p>
            <p className="card__expiry">
              <span>Exp</span> <Digits text={card.expiry} />
            </p>
          </>
        )}
        {kind === 'ring' && (
          <>
            <img className="card__art" src={clayRing} alt="" />
            <span className="card__band" />
            {chip}
            <span className="card__figure">
              <Digits text={card.figure} />
            </span>
            {holder}
          </>
        )}
        {kind === 'blocks' && (
          <>
            <img className="card__art" src={clayBlocks} alt="" />
            {strip}
            {chip}
          </>
        )}
        {kind === 'cubes' && (
          <>
            <img className="card__art" src={clayCubes} alt="" />
            {chip}
            <Asterisk className="card__star" />
            <span className="card__figure">
              <Digits text={card.figure} />
            </span>
            {holder}
          </>
        )}
        {kind === 'sheets' && (
          <>
            <img className="card__art" src={claySheets} alt="" />
            <BrandMark className="card__mark" />
            {chip}
            {holder}
          </>
        )}
        {kind === 'blush' && (
          <>
            <img className="card__art" src={clayBlush} alt="" />
            {strip}
            {chip}
          </>
        )}
        {/* The network's mark, last so it prints over the face: the same place on every card. */}
        <MastercardMark className="card__network" />
      </div>
    </div>
  )
}
