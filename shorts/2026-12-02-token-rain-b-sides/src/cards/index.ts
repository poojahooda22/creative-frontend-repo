import type { CardDef } from '../engine/card'
import { cloudflare } from './cloudflare'
import { figma } from './figma'
import { meta } from './meta'
import { netflix } from './netflix'
import { slack } from './slack'
import { spotify } from './spotify'
import { stripe } from './stripe'
import { x } from './x'

/** The set, in the order the cards are numbered: dark and light alternate where they can. */
export const CARDS: CardDef[] = [netflix, stripe, spotify, cloudflare, figma, meta, x, slack]
