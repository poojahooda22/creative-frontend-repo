# Orbit Ride Search

- **Date:** 2026-12-10
- **Concept:** Orbit, a ride app's two busiest screens on iPhone: choosing a trip, then the wait for a driver. They follow a real ride app's screens closely, with one change: while Orbit searches, light races in along the real streets around your pickup in Indiranagar, Bengaluru, meets at your dot and rings out. After three pings the sheet turns into the driver's card, the view pulls back, a light runs the driver's route to your pickup, and the dot locks.
- **References:**
  - The screens: screenshots of a real ride app's "Choose a trip" and "Ride requested / Finding drivers nearby" screens, shared by the owner (private, not in this repo). Layout, sizes and colours were measured from them; the brand, names, fonts, car art and the rider's own addresses are not used.
  - The motion: Artem's location animation on Pinterest (board "App ui motion"): https://in.pinterest.com/pin/706150416634738321/ . Studied frame by frame in a logged-in Chrome, measured from the video's pixels; nothing was downloaded.
- **Principle:** keep the product's screens as riders know them, and change one thing, the search, into a dot found from every direction on the pin's 3-second beat.
- **Technique:** OpenStreetMap data drawn as WebGL geometry (three.js; roads as instanced segments of fixed screen width, the deck.gl PathLayer idea), light trails in the manner of deck.gl's TripsLayer, a shader for the dot and its rings, a Web Worker for the map build, React for the screens, cars rendered in Blender 5.2 Cycles.
- **Skills used:** short-craft, design-taste-frontend, emil-design-eng, better-accessibility, apple-design, threejs-visual-validation.
- **Credits:** Artem (the search animation). Map data © OpenStreetMap contributors, ODbL 1.0 (also credited on the map); `src/map/bengaluru-east.json`, built from that data, is shared under the ODbL 1.0 too. Inter by Rasmus Andersson and Noto Sans Kannada (both OFL). Phosphor Icons (MIT). three.js (MIT).
- **Live:** not deployed.

## The reference screens, measured (points)

| | Choose a trip | Ride requested |
|---|---|---|
| Sheet top | 515 | 327 (the sheet runs off the screen and scrolls) |
| Heading | 20 pt semibold, cap top 543.7 | 20 pt semibold, cap top 360; 17 pt grey line under it |
| Content | ride card 358 x 88 with a 2.3 pt white border; Cash row with a 31 pt green tile; 294 x 56 light button and a 56 pt calendar button | 4 pt blue progress bar; 358 x 71 brown Live Activities banner; details card 358 x 108; add-extra card with three 103 x 36 buttons |
| Over the map | back circle 48 pt; trip pill 154 x 54 (pickup with a blue dot, destination bold) | collapse circle 48 pt; Safety pill 97 x 48 with a blue shield |
| Map | slate land rgb(62, 67, 76), roads darker than land, blue area names over their Kannada names, white route 4 pt, pickup a white circle, destination a white square, a "7 min" bubble | grey route, black square-cornered tags beside the pickup and the destination |

Measured again on our screens at the same scale (1170 x 2532 px): the trip sheet's top, heading, card, Cash row and button match to within 1 pt; the searching sheet's heading, progress bar, banner and details card to within 1 pt.

## The search motion, measured

720 x 720 video, 12 s, four identical 3-second cycles; times from the start of a cycle.

| Time | What happens | Measured |
|---|---|---|
| 0.00 to 0.66 s | Light trails enter from the edges and race along the streets toward the dot, turning at corners | heads close in at about 160 px/s, rising to about 220 px/s |
| 0.66 s | The trails meet at the dot as a cross | |
| 0.85 to 1.15 s | The dot burns white and glows | peak at 0.99 s |
| 1.20 to 2.45 s | Two translucent blue discs with light rims grow from the dot | outer radius 18, 32, 44, 56, 79, 101, 113 px at 0.05, 0.3, 0.5, 0.7, 0.9, 1.1, 1.25 s; the inner disc stops at about 60 px |
| 1.9 to 2.7 s | The discs fade, then are cut | |

The dot: blue rgb(37, 131, 250), about 19 px across, in a 2 px white ring, tinting the streets around it blue.

## What changed from the references

- **The brand and names.** Orbit, "Orbit Go AC", Inter instead of the app's own typeface, our own cars from Blender. The rider's addresses in the screenshots are replaced by a demo trip: 100 Feet Road, Indiranagar, to Ulsoor Lake (3.2 km, routed on real streets).
- **The map.** OpenStreetMap instead of the app's map provider, styled to the measured colours, north up. The view is closer than in the screenshots because the trip is shorter; minor streets fade as it pulls back, as on the reference map.
- **The search.** The ride app's own searching animation is replaced by the pin's: trails, cross, flash and rings at the pickup, on real street routes from all four arms of the junction. The ride app shows parked cars around the pickup; here the trails are the drivers coming in.
- **The match**, which neither reference shows: Orbit's card for the driver, then a light along the driver's 2.4 km route from the car to the pickup, and a lock ring.
- **Demo controls.** Choose starts the search; Search again (and Start over beside the phone) return to the trip. Allow, the extra amounts and Confirm work; Back, Collapse, Safety, the calendar, the options button, Call, Message and Share show a short note.

## How it is built

- **Map data** (`prep/build-map.mjs`): two Overpass extracts (roads; areas and place names) projected to metres around the pickup and delta-encoded (315 KB, 122 KB gzipped). The same script runs Dijkstra over the drivable streets from the pickup for the trip to Ulsoor Lake, 38 trail routes of 1.3 to 3.2 km grouped by the junction arm they arrive on, and the driver's way in from the south-east.
- **Map drawing** (`src/map/scene.ts`): land areas and water as triangles; roads as one instanced quad per segment, cut to a fixed width on screen by their distance field (41,000 segments in under 1 MB); the trip as a screen-width line; north up. One small shader turns metres into screen pixels, so the view can move between screens and stay sharp.
- **Off the main thread** (`src/map/build.worker.ts`): parsing and triangulating run in a Web Worker and the typed arrays are handed over without copying. Shaders compile with `compileAsync` before the first frame.
- **Trails, dot and rings** (`src/map/shaders`, `src/map/timeline.ts`): as measured above, in screen pixels, so the motion reads the same at any zoom.
- **Over the map** (`src/ride/MapOverlay.tsx`): area names in English and Kannada (from OpenStreetMap's `name:kn`), markers, tags, the ETA bubble and the car, in HTML. Sizes are measured once; each frame only works out positions, writes transforms for names on show, and hides names that would collide.
- **The sheet** (`src/ride/Sheet.tsx`): its three states stay laid out so their heights are known; the sheet animates its height between them, and the map frames the action in the space above.
- **Cars** (`bake/car.py`): one procedural sedan, rendered from above for the map and in three-quarter view for the ride card, each with its shadow baked in (a CSS filter appearing mid-animation cost a stall).
- **Reduced motion:** the map shows one still per screen; the driver card still arrives, on a timer; the sheet changes height at once.
- **Review hook:** `?at=<seconds>` opens the search pinned at that instant, for stills and frame-by-frame filming.

## Commands

```
pnpm --filter ./shorts/2026-12-10-orbit-ride-search dev
pnpm --filter ./shorts/2026-12-10-orbit-ride-search build
node prep/build-map.mjs <roads.json> <areas.json> src/map/bengaluru-east.json
"C:\Program Files\Blender Foundation\Blender 5.2\blender.exe" -b --factory-startup --python-exit-code 1 --python bake/car.py -- <out.png> final [top|side]
node check/screen.mjs <url> <out.png> [at]
node check/stills.mjs <url> <outDir> [times]
node check/flow.mjs <url>
node check/sizes.mjs <url> <outDir>
node check/frames.mjs <url?at=1.06> 390 844 2 3 [cpuThrottle]
node check/transition.mjs <url> [cpuThrottle] [match]
node check/load.mjs <url> [cpuThrottle]
```

The Overpass queries, box 12.918, 77.598, 12.990, 77.672, `out geom qt`: roads (`highway` motorway to living_street), and areas and places (parks and other green leisure and landuse, commercial, industrial, military and railway landuse, aerodromes, water, and `place` suburb, neighbourhood and quarter nodes).

## Checks (2026-12-10, this machine, headless Chrome)

- `check/flow.mjs`: 19 of 19 on the dev server and on the production build: the trip screen, the schedule note, Choose, the search, an extra amount confirmed, the driver card on its own (9.3 to 9.4 s after Choose), the car, the Call note, Search again, reduced motion (still map, card on its timer), no page overflow, no console problems.
- `check/sizes.mjs`: no overflow at 360 x 640, 375 x 667, 390 x 844, 430 x 932, 768 x 1024, 1280 x 720, 1440 x 960 and 1920 x 1080.
- Frame times at 390 x 844 and 2x density with the CPU throttled 4x: pinned at the cross, the ring and the route, 180 of 180 frames at 16.7 ms. Live, through the zoom out after Choose and through the match, on a reload: 0 frames over 20 ms. On a freshly started Chrome's first load, one frame at the match takes about 150 ms with no script running: the browser's GPU process preparing new drawing work, gone on reload. GPU: RTX 3060 Ti. Not measured on a phone.
- Load (`check/load.mjs`, production build, reload): no long tasks with the CPU at normal speed, the map running 97 ms after navigation; with the CPU throttled 4x, two one-off tasks of 55 and 88 ms as the map first draws.

## Known limits

- The map draws every frame while the tab is visible.
- The trail sets repeat every four cycles; the demo finds a driver after three.
- The map holds an 8 x 8 km box; the views stay well inside it.
- The ride card's car and the map's car are stylised, not a real model.
