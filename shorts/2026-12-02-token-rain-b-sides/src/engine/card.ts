import type { Kit, World } from './world'

export interface Theme {
  bg: string
  ink: string
  rule: string
  accent: string
}

export interface CardMeta {
  slug: string
  /** The brand, set large in the footer. */
  name: string
  /** The weather report, in the accent colour. */
  label: string
  caption: string
  /** Header tag, to the right of the swatch. */
  tag: string
  /** One colour, or four for a multi-colour mark. */
  swatch: string[]
  /** In the film, the colour of the one drop that brings this card. The accent, unless the brand's own colour is another. */
  drop?: string
  theme: Theme
}

/** What a card may change from moment to moment. */
export interface Look {
  tag?: string
  bg?: string
}

export interface CardScene {
  kit: Kit
  /** Place every instance for loop time t, in [0, LOOP). Must depend on t alone. */
  update(t: number): void
  /** Interface pieces drawn over the scene, in design pixels. */
  overlay?(g: CanvasRenderingContext2D, t: number): void
  look?(t: number): Look
}

export interface CardDef {
  meta: CardMeta
  create(world: World): CardScene
}
