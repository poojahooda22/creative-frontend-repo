// Not a page of the site. `?faces` lays every card face and app screen out flat at a fixed size, so
// bake/faces.mjs can photograph them as the pictures Blender wraps on the 3D cards and phones.

import type { ReactElement } from 'react'
import { CARDS } from '../content.ts'
import type { CardKind } from '../content.ts'
import { CardFace } from '../ui/CardFace.tsx'
import { ActivityScreen, BalanceScreen, WalletScreen } from '../ui/screens.tsx'
import './faces.css'

export function Faces(): ReactElement {
  return (
    <main className="faces">
      {(Object.keys(CARDS) as CardKind[]).map((kind) => (
        <div className="faces__card" data-face={`card-${kind}`} key={kind}>
          <CardFace kind={kind} />
        </div>
      ))}
      <div className="faces__screen" data-face="screen-activity">
        <ActivityScreen />
      </div>
      <div className="faces__screen" data-face="screen-balance">
        <BalanceScreen />
      </div>
      <div className="faces__screen" data-face="screen-wallet">
        <WalletScreen index={0} />
      </div>
    </main>
  )
}
