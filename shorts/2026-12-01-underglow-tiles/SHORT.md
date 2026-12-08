# Underglow Tiles

- **Date:** 2026-12-01
- **Concept:** A banking hero whose six tiles reassemble for each product, lit by a glowing strip under every tile
- **Reference:** the Lead Bank website concept on Dribbble: dark 3D tiles with light leaking from under them, and a product menu on the left. The browser session that had the shot open named Milkinside as its author. The shot link is still missing, and the author needs confirming against it before this is posted.
- **Principle:** light that comes from under an object shows its outline, its height and its contact with the floor at once. A lifted tile throws a wider, fainter pool of light, so the glow also tells you what is moving.
- **Technique:** three.js scene with a React page over it; details below
- **Skills used:** short-craft, design-taste-frontend, threejs-skill-router, threejs-bloom, emil-design-eng
- **Credits:** the idea of tiles lit from beneath and a product menu that rearranges them comes from the reference above. The pinwheel, staircase and arc formations, the tile set, the dot-matrix patterns, the Inlay brand and all copy were made for this short.
- **Live:**

## How it is built

- **Tiles.** Six pieces: four right triangles, one low display tile, one taller block. Each outline is a convex polygon with corners rounded as true arcs, extruded with a negative bevel offset so the widest point is the footprint. Flat faces keep flat normals; walls and edges are welded and smoothed, which gives the soft pillow edge.
- **Under-glow, in three layers that share one colour.**
  1. A flat strip under each tile (`rim.frag`), brightest just inside the outline, with one highlight that travels around the tile by arc length.
  2. The light on the floor (`halo.frag`), computed from the signed distance to the tile's footprint. It widens and fades as the tile rises.
  3. A catch light on the tile's own lower edge, added to three's standard material through `onBeforeCompile`. This is the one shader that is not a GLSL ES 3.0 `ShaderMaterial`: rewriting the standard material's lighting and shadows by hand would have been far more code for the same picture.
- **Display tile.** A 9 by 9 dot matrix drawn in `display.frag`, one pattern per product. Each dot changes over at its own moment.
- **Light and shadow.** One directional key from behind and to the left, a hemisphere fill and soft room reflections. The shadow map is redrawn only while tiles move. The pool of light on the floor is painted in the floor's vertex colours.
- **Post.** `EffectComposer` on a multisampled half-float target, then `UnrealBloomPass` with a threshold of 1.0 so only the strips and dots bloom, then `OutputPass` with ACES tone mapping.
- **Motion.** GSAP drives one progress value per tile. Position, hop, turn and lean are computed from it every frame, so a new choice can interrupt a move from wherever the tiles are. Tiles that sit on others leave first and land last, and each tile flies in its own lane of height.
- **Camera.** A 24 degree lens with a view offset that puts the tiles beside the text on wide screens and between the headline and the tabs on upright ones, plus a slow drift and a small pointer parallax.
- **Page.** React tabs with roving focus, arrow keys, Home and End. The line under the open product fills over 7 seconds, then the next product opens; hover or keyboard focus pauses it. Once the visitor picks a product, by click or by key, the products stop taking turns. Geist Variable is self-hosted.
- **Slower devices.** Touch devices start at pixel ratio 1.5 with 2 samples. If frames average slower than 48 a second, the pixel ratio steps down by 0.25 until it reaches 1.

## Switches for checking

Add these to the address:

| Switch | Effect |
|---|---|
| `?state=0`, `1` or `2` | Opens on that product |
| `?still` | Holds one fixed frame with no motion, for repeatable screenshots |
| `?post=0` | Turns the bloom off, to see the scene with no post effect |

## Measured on 2026-12-01

Headless Chrome on the development desktop (NVIDIA RTX 3060 Ti, Direct3D 11), production build.

| Check | Result |
|---|---|
| `pnpm build` | Passes |
| Console | No errors or warnings in the production build |
| 1440 by 900, at rest and during a move | 60 frames a second, 16.7 ms mean, no frame over 20 ms |
| 390 by 844 phone viewport, CPU slowed 4 times | 60 frames a second, no frame over 20 ms |
| Same, with the 60 frame cap removed | 0.32 ms a frame at the phone canvas of 585 by 1266 (0.44 ms during a move), 0.54 ms at 1440 by 900, 2.7 ms at 3840 by 2160 |
| Sideways scroll at 390, 1024, 1440 | None |
| Reduced motion | One still frame; a choice jumps straight to the new formation; no auto-advance |
| Keyboard | Arrow keys, Home and End move the selection and the focus, and wrap at both ends |
| Product tour | Advances every 7 seconds while untouched; stays put after a click or a key |
| WebGL switched off | Flat backdrop, a sentence saying why, tabs still work, the error is logged |

Not measured on a real phone. The numbers above show the code side is light and how much headroom this desktop GPU has; they do not prove 60 frames a second on a mid-range phone.

One thing is unexplained: with the cap removed, the 1440 by 900 run had occasional long frames (33 of 5,543 over 20 ms, the longest 83 ms). With the normal 60 frame cap there were none in any run.

To run the checks again, serve the build with `pnpm preview --port 4317`, then:

```bash
node check/browser-check.mjs <folder for screenshots> http://localhost:4317/ <scenario>
```

Scenarios: `motion`, `phone`, `behaviour`, `tour`, `perf`, `uncapped` (set `CHROME_FLAGS="--disable-gpu-vsync --disable-frame-rate-limit"`) and `fallback` (set `CHROME_FLAGS="--disable-3d-apis"`). The script needs Node 22 and Chrome at its default Windows path. Stills from the last run are in `captures/`.

## Not done yet

- A test on a real phone, and a recorded clip for posting.
- Ambient occlusion or baked contact shadows, and depth of field. These are the main gaps against the reference's lighting.
- The review pass from the short-craft table (audit-ai-design-slop, threejs-visual-validation, review-animations, red-negation-loop).
- Recovery from a lost WebGL context.
- The navigation links and buttons lead nowhere.
- In development on Windows, three.js prints one shader-compiler warning (X4122) from its own depth-packing code. Shader log checks are switched off in the production build, as three.js recommends.
- The script bundle is 873 kB (248 kB gzipped), most of it three.js. It is not split.
