// Writes the tile shapes and formations from src/tiles.ts to bake/layout.json, so the Blender
// script builds exactly the layout the page uses. Run from the short's folder:
//   node bake/export-layout.mjs
import { writeFileSync } from 'node:fs'
import {
  BEVEL,
  CORNER_RADIUS,
  FORMATIONS,
  RIM_INSET,
  RIM_OUTSET,
  TILES,
  offsetPolygon,
  roundedOutline,
} from '../src/tiles.ts'

const layout = {
  bevel: BEVEL,
  cornerRadius: CORNER_RADIUS,
  tiles: TILES.map((tile) => ({
    id: tile.id,
    kind: tile.kind,
    height: tile.height,
    // Shape plane x, y. In Blender these are X and Y with Z up; in three.js they are x and -z.
    outline: roundedOutline(tile.footprint, CORNER_RADIUS),
    rimInner: roundedOutline(offsetPolygon(tile.footprint, -RIM_INSET), CORNER_RADIUS - RIM_INSET),
    rimOuter: roundedOutline(offsetPolygon(tile.footprint, RIM_OUTSET), CORNER_RADIUS + RIM_OUTSET),
  })),
  // Poses are in three.js floor coordinates: x, z, height y, and yaw about the vertical axis.
  formations: FORMATIONS.map((formation) => ({ poses: formation.poses, glow: formation.glow })),
}
writeFileSync(new URL('./layout.json', import.meta.url), JSON.stringify(layout))
console.log(`layout.json: ${layout.tiles.length} tiles, ${layout.formations.length} formations`)
