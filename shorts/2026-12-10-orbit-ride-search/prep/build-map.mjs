// Builds the map the short draws from two OpenStreetMap extracts (Overpass JSON, `out geom`):
// the roads, and the areas and place names. Everything is projected to metres around the pickup
// (100 Feet Road x 12th Main Road, Indiranagar), north up, y pointing down the screen, rounded to
// whole metres and delta-encoded. It also routes on the street graph: the trip to Ulsoor Lake,
// the searching trails into the pickup from every side, and the matched driver's way in.
// usage: node prep/build-map.mjs <roads.json> <areas.json> <out.json>
// Map data © OpenStreetMap contributors, ODbL 1.0.
import { readFileSync, writeFileSync } from 'node:fs'

const [roadsSrc, areasSrc, out] = process.argv.slice(2)
if (!roadsSrc || !areasSrc || !out) {
  console.error('usage: node prep/build-map.mjs <roads.json> <areas.json> <out.json>')
  process.exit(1)
}

const DRIVABLE = new Set(['motorway', 'motorway_link', 'trunk', 'trunk_link', 'primary', 'primary_link', 'secondary', 'secondary_link', 'tertiary', 'tertiary_link', 'residential', 'unclassified', 'living_street'])
const DARK = (t) => ['commercial', 'industrial', 'military', 'railway'].includes(t.landuse) || t.aeroway === 'aerodrome'
const LIGHT = (t) =>
  ['park', 'garden', 'pitch', 'golf_course', 'stadium', 'common'].includes(t.leisure) ||
  ['grass', 'recreation_ground', 'forest', 'meadow', 'cemetery', 'village_green'].includes(t.landuse) ||
  ['wood', 'scrub'].includes(t.natural)

const roadsData = JSON.parse(readFileSync(roadsSrc, 'utf8'))
const areasData = JSON.parse(readFileSync(areasSrc, 'utf8'))
const elements = [...roadsData.elements, ...areasData.elements]
const ways = elements.filter((e) => e.type === 'way' && e.geometry)
const relations = elements.filter((e) => e.type === 'relation' && e.members)
const placeNodes = elements.filter((e) => e.type === 'node' && e.tags?.place)

// ---------------------------------------------------------------- the pickup and the projection

const coord = new Map()
for (const w of ways) w.nodes.forEach((id, i) => coord.set(id, w.geometry[i]))
const nodesNamed = (name) => new Set(ways.filter((w) => w.tags?.name === name).flatMap((w) => w.nodes))
const feet = nodesNamed('100 Feet Road')
const junction = [...nodesNamed('12th Main Road')].filter((id) => feet.has(id))
if (junction.length === 0) throw new Error('no node shared by 100 Feet Road and 12th Main Road')
const lat0 = junction.reduce((s, id) => s + coord.get(id).lat, 0) / junction.length
const lon0 = junction.reduce((s, id) => s + coord.get(id).lon, 0) / junction.length
const KX = Math.cos((lat0 * Math.PI) / 180) * 111320
const KY = 110574
const project = (p) => [(p.lon - lon0) * KX, (lat0 - p.lat) * KY]

// ---------------------------------------------------------------- geometry helpers

function simplify(points, tolerance) {
  if (points.length < 3) return points
  const keep = new Uint8Array(points.length)
  keep[0] = keep[points.length - 1] = 1
  const stack = [[0, points.length - 1]]
  while (stack.length) {
    const [a, b] = stack.pop()
    const [ax, ay] = points[a]
    const [bx, by] = points[b]
    const dx = bx - ax
    const dy = by - ay
    const len2 = dx * dx + dy * dy || 1
    let worst = -1
    let index = -1
    for (let i = a + 1; i < b; i++) {
      const [px, py] = points[i]
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2))
      const d = Math.hypot(px - (ax + t * dx), py - (ay + t * dy))
      if (d > worst) {
        worst = d
        index = i
      }
    }
    if (worst > tolerance) {
      keep[index] = 1
      stack.push([a, index], [index, b])
    }
  }
  return points.filter((_, i) => keep[i])
}

const area = (ring) => {
  let s = 0
  for (let i = 0; i < ring.length; i++) {
    const [x1, y1] = ring[i]
    const [x2, y2] = ring[(i + 1) % ring.length]
    s += x1 * y2 - x2 * y1
  }
  return Math.abs(s) / 2
}

// Delta-encoded integer metres: [x0, y0, dx1, dy1, ...].
function encode(pts) {
  const list = []
  let px = 0
  let py = 0
  pts.forEach(([x, y], i) => {
    const rx = Math.round(x)
    const ry = Math.round(y)
    if (i === 0) list.push(rx, ry)
    else list.push(rx - px, ry - py)
    px = rx
    py = ry
  })
  return list
}

const ringOf = (geometry) => {
  const pts = geometry.map(project)
  if (pts.length > 1) {
    const [fx, fy] = pts[0]
    const [lx, ly] = pts[pts.length - 1]
    if (fx === lx && fy === ly) pts.pop()
  }
  return pts
}

// ---------------------------------------------------------------- map layers

const roads = {}
const dark = []
const light = []
const water = []
const addArea = (list, geometry, minArea) => {
  const ring = simplify(ringOf(geometry), 2)
  if (ring.length >= 3 && area(ring) >= minArea) list.push(encode(ring))
}
for (const w of ways) {
  const t = w.tags ?? {}
  if (DRIVABLE.has(t.highway)) (roads[t.highway] ??= []).push(encode(simplify(w.geometry.map(project), 1.5)))
  else if (t.natural === 'water') addArea(water, w.geometry, 200)
  else if (DARK(t)) addArea(dark, w.geometry, 2500)
  else if (LIGHT(t)) addArea(light, w.geometry, 1200)
}
const waterRings = new Map() // relation name -> its outer rings, for finding a named lake
for (const r of relations) {
  const t = r.tags ?? {}
  const target = t.natural === 'water' ? water : DARK(t) ? dark : LIGHT(t) ? light : null
  if (!target) continue
  for (const m of r.members) {
    if (m.role !== 'outer' || !m.geometry) continue
    addArea(target, m.geometry, 200)
    if (t.natural === 'water' && t.name) {
      const rings = waterRings.get(t.name) ?? []
      rings.push(ringOf(m.geometry))
      waterRings.set(t.name, rings)
    }
  }
}

const places = placeNodes
  .filter((n) => n.tags.name)
  .map((n) => {
    const [x, y] = project(n)
    return { name: n.tags.name, kn: n.tags['name:kn'] ?? null, kind: n.tags.place, x: Math.round(x), y: Math.round(y) }
  })

// ---------------------------------------------------------------- the street graph

const PICKUP = 'P'
const junctionSet = new Set(junction)
const key = (id) => (junctionSet.has(id) ? PICKUP : String(id))
const position = new Map([[PICKUP, [0, 0]]])
const edges = new Map()
const link = (a, b, length) => {
  if (a === b) return
  if (!edges.has(a)) edges.set(a, [])
  if (!edges.has(b)) edges.set(b, [])
  edges.get(a).push([b, length])
  edges.get(b).push([a, length])
}
for (const w of ways) {
  if (!DRIVABLE.has(w.tags?.highway)) continue
  w.nodes.forEach((id, i) => {
    const k = key(id)
    if (!position.has(k)) position.set(k, project(w.geometry[i]))
    if (i > 0) {
      const prev = key(w.nodes[i - 1])
      const [ax, ay] = position.get(prev)
      const [bx, by] = position.get(k)
      link(prev, k, Math.hypot(bx - ax, by - ay))
    }
  })
}

// Dijkstra from the pickup over street length, with a binary heap.
const dist = new Map([[PICKUP, 0]])
const via = new Map()
const heap = [[0, PICKUP]]
const push = (item) => {
  heap.push(item)
  let i = heap.length - 1
  while (i > 0) {
    const p = (i - 1) >> 1
    if (heap[p][0] <= heap[i][0]) break
    ;[heap[p], heap[i]] = [heap[i], heap[p]]
    i = p
  }
}
const pop = () => {
  const top = heap[0]
  const last = heap.pop()
  if (heap.length) {
    heap[0] = last
    let i = 0
    for (;;) {
      const l = 2 * i + 1
      const r = l + 1
      let m = i
      if (l < heap.length && heap[l][0] < heap[m][0]) m = l
      if (r < heap.length && heap[r][0] < heap[m][0]) m = r
      if (m === i) break
      ;[heap[m], heap[i]] = [heap[i], heap[m]]
      i = m
    }
  }
  return top
}
while (heap.length) {
  const [d, k] = pop()
  if (d > dist.get(k)) continue
  for (const [n, len] of edges.get(k) ?? []) {
    const nd = d + len
    if (nd < (dist.get(n) ?? Infinity)) {
      dist.set(n, nd)
      via.set(n, k)
      push([nd, n])
    }
  }
}

// The route from a node to the pickup, as points from that node to the pickup.
function routeFrom(k) {
  const pts = []
  for (let cur = k; cur !== undefined; cur = via.get(cur)) pts.push(position.get(cur))
  return pts
}
const bearing = ([x, y]) => ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360 // 0 = north, clockwise
const sideOf = (deg) => ['N', 'E', 'S', 'W'][Math.round(deg / 90) % 4]
const angleGap = (a, b) => Math.abs(((a - b + 540) % 360) - 180)

let seed = 20261210
const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0
  return seed / 2 ** 32
}

// ---------------------------------------------------------------- the trip: to Ulsoor Lake

const lake = waterRings.get('Ulsoor Lake')
if (!lake) throw new Error('Ulsoor Lake is not in the areas extract')
let cx = 0
let cy = 0
let n = 0
for (const ring of lake) for (const [x, y] of ring) (cx += x), (cy += y), n++
cx /= n
cy /= n
// The drop-off: the street node nearest the lake's south-east shore, toward the pickup.
let drop = null
let dropScore = Infinity
for (const [k, [x, y]] of position) {
  if (!dist.has(k)) continue
  const d = Math.hypot(x - cx, y - cy)
  if (d < 250 || d > 700) continue
  const score = d + 0.4 * angleGap(bearing([x - cx, y - cy]), bearing([-cx, -cy])) * 3
  if (score < dropScore) {
    dropScore = score
    drop = k
  }
}
if (!drop) throw new Error('no street node near Ulsoor Lake')
const trip = routeFrom(drop).reverse() // pickup to drop-off
const [dropX, dropY] = position.get(drop)

// ---------------------------------------------------------------- the searching trails

// At the search view's 14 m per px these streets start 90 to 230 px out, as the reference's do.
const TRAIL_MIN_M = 1300
const TRAIL_MAX_M = 3200
const candidates = { N: [], E: [], S: [], W: [] }
for (const [k, d] of dist) {
  if (k === PICKUP || d < TRAIL_MIN_M || d > TRAIL_MAX_M) continue
  const [x, y] = position.get(k)
  if (Math.hypot(x, y) < 900) continue
  const route = routeFrom(k)
  const approach = route[route.length - 2]
  candidates[sideOf(bearing(approach))].push({ route, d, start: bearing([x, y]), r: random() })
}
const trails = []
for (const side of ['N', 'E', 'S', 'W']) {
  const picked = []
  for (const c of candidates[side].sort((a, b) => a.r - b.r)) {
    if (picked.length >= 10) break
    if (picked.some((p) => angleGap(p.start, c.start) < 14 && Math.abs(p.d - c.d) < 600)) continue
    picked.push(c)
  }
  for (const p of picked) trails.push({ side, length: Math.round(p.d), route: encode(simplify(p.route, 2)) })
  console.log(`${side}: ${candidates[side].length} candidates, kept ${picked.length}`)
}

// ---------------------------------------------------------------- the matched driver

// About 2.4 km out to the south-east, so its way in does not run along the trip.
let driver = null
let best = Infinity
for (const [k, d] of dist) {
  if (d < 2100 || d > 2800) continue
  const score = angleGap(bearing(position.get(k)), 135) + Math.abs(d - 2400) / 25
  if (score < best) {
    best = score
    driver = { length: Math.round(d), route: encode(simplify(routeFrom(k), 2)) }
  }
}
if (!driver) throw new Error('no driver start found')

const map = {
  attribution: '© OpenStreetMap contributors',
  license: 'ODbL 1.0',
  osmBase: areasData.osm3s?.timestamp_osm_base ?? null,
  pickup: { lat: +lat0.toFixed(6), lon: +lon0.toFixed(6), name: '100 Feet Road' },
  drop: { x: Math.round(dropX), y: Math.round(dropY), name: 'Ulsoor Lake' },
  roads,
  dark,
  light,
  water,
  places,
  trip: { length: Math.round(dist.get(drop)), route: encode(simplify(trip, 2)) },
  trails,
  driver,
}
const json = JSON.stringify(map)
writeFileSync(out, json)
const count = (o) => Object.values(o).reduce((s, l) => s + l.length, 0)
console.log(`pickup ${lat0.toFixed(6)}, ${lon0.toFixed(6)}; ${count(roads)} roads, ${dark.length} dark areas, ${light.length} green areas, ${water.length} water; ${places.length} places; trip ${map.trip.length} m; ${trails.length} trails; driver ${driver.length} m; ${(json.length / 1024).toFixed(0)} KB`)
