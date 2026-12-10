import type { Ref } from 'react'
import { ArrowLeft, CaretDown, ShieldCheck } from '@phosphor-icons/react'
import type { Phase } from '../map/scene'
import { TRIP } from './trip'

interface TopBarProps {
  phase: Phase
  onNote: (text: string) => void
  ref: Ref<HTMLDivElement>
}

/** The controls over the map: back and the trip pill while choosing, collapse and Safety after. */
export function TopBar({ phase, onNote, ref }: TopBarProps) {
  const choosing = phase === 'choose'
  return (
    <div className="topbar" ref={ref}>
      <div className="topbar__set" data-active={choosing} inert={!choosing}>
        <button type="button" className="round" aria-label="Back to where to" onClick={() => onNote('This demo starts at choosing a trip.')}>
          <ArrowLeft size={26} weight="regular" aria-hidden="true" />
        </button>
        <p className="pill">
          <span className="pill__from">
            <span className="pill__dot" aria-hidden="true" />
            <span className="visually-hidden">From </span>
            {TRIP.pickup}
          </span>
          <span className="pill__to">
            <span className="visually-hidden">To </span>
            {TRIP.drop}
          </span>
        </p>
      </div>
      <div className="topbar__set" data-active={!choosing} inert={choosing}>
        <button type="button" className="round" aria-label="Collapse the map" onClick={() => onNote('The map stays open in this demo.')}>
          <CaretDown size={26} weight="regular" aria-hidden="true" />
        </button>
        <button type="button" className="safety" onClick={() => onNote('Safety tools are not part of this demo.')}>
          <ShieldCheck size={20} weight="fill" aria-hidden="true" />
          Safety
        </button>
      </div>
    </div>
  )
}
