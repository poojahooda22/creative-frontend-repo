import { CARDS } from './cards'
import { Poster, type Loaded } from './engine/poster'
import { World } from './engine/world'

/** Every card built once, and one poster canvas to draw any of them into. */
export class Film {
  readonly poster: Poster
  readonly cards: Loaded[]
  private readonly world: World

  /** `scale` is canvas pixels per design pixel (1.5 gives 1080 by 1620). */
  constructor(scale: number, supersample = 1) {
    this.world = new World()
    this.poster = new Poster(this.world, scale, supersample)
    this.cards = CARDS.map((def, index) => ({ def, scene: def.create(this.world), index, total: CARDS.length }))
  }

  index(slug: string): number {
    const found = this.cards.findIndex((card) => card.def.meta.slug === slug)
    if (found < 0) throw new Error(`no card named "${slug}"`)
    return found
  }

  draw(index: number, t: number): void {
    this.poster.draw(this.cards[index], t)
  }

  dispose(): void {
    for (const card of this.cards) card.scene.kit.dispose()
    this.world.dispose()
  }
}
