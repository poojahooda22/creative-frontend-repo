# Daylight Homes

- **Date:** 2026-12-01
- **Concept:** A property page where every home is a plaster scale model and the visitor moves the sun
- **Reference:** the "Realest" landing page on SceneAI (sceneai.art, a paid prompt; only its 10-second preview video was studied). A property agency page with a cream and plum palette, an italic serif headline, a hero video of a building assembling itself, a 2 by 2 grid of listings, testimonials, a journal, questions and a footer.
- **Principle:** stay in the same field and keep the job of each section, but find one idea of our own for the hero. Realest shows a building being built. This page shows a home's light instead: the thing a buyer cannot see on a listing and cannot judge in one visit.
- **Technique:** Blender models, bakes and renders; three.js draws the live hero; details below
- **Skills used:** short-craft, design-taste-frontend, emil-design-eng, threejs-visual-validation, 3d-high-poly-models
- **Credits:** the section order (hero, homes, questions, closing band, footer) follows the reference. The idea of selling homes by their light, the scale-model look, the sun dial, the four house designs, the Clerestory brand, the palette, the type and all words and images were made for this short. No image or text from the reference is used.
- **Live:**

## How it is built

- **Models.** `bake/houses.py` builds four homes in Blender 5.2 from boxes, slats, fins, spheres and one pitched roof, each on a card base. They are run from the command line; nobody modelled by hand.
- **Stills.** Each home is rendered twice in Cycles, at a morning and an evening hour, with the sun placed by the same formula the page uses. The background is clear and a shadow catcher keeps the shadows, so the models stand on the page's own paper colour.
- **Live hero.** The first home is exported as `house.glb` (97 kB, 1,884 triangles, one mesh per material). Its light has two parts:
  1. **The sun** is a live directional light with a variance shadow map, so shadows slide smoothly as the hour changes. The map is redrawn only when the sun moves.
  2. **The sky** is baked in Cycles: one greyscale map of how much sky every surface sees, including light bounced between white walls. three.js applies it as the ambient-occlusion map of an ambient light, which is exactly what that map means.
  A weak hemisphere light adds the sun's colour bounced up off the ground.
- **The page is the table.** The canvas is transparent and covers the whole hero. A `ShadowMaterial` plane draws only the shadows that fall off the model's base, so they run across the page and behind the headline.
- **Sun position.** `src/sun.ts` computes the sun's height and bearing for a solar hour, a latitude of 41 degrees north and a declination for the season. The dial runs from 0.9 hours after sunrise to 0.9 hours before sunset. The chart and the table in the Light section come from the same code, so those figures are real.
- **Colour through the day.** The sun warms and weakens as it drops, the sky light turns from blue to pink, the exposure opens up by as much as 35 percent, and a warm wash fades in over the paper.
- **Page.** React with plain CSS. Instrument Sans (condensed for headlines) and JetBrains Mono for figures, both self-hosted. The questions use native `details` elements sharing one name, so one is open at a time.
- **Loading.** three.js, the scene and the stage are a separate lazy bundle: the first script is 76 kB gzipped and the words appear before the 3D arrives. The frame loop stops while the hero is scrolled out of view.

## Switches for checking

| Switch | Effect |
|---|---|
| `?hour=8.4` | Holds the sun at that solar hour and does not play |
| `?match` | Shows the model alone, from the exact camera of the Blender stills |

## Measured on 2026-12-01

Headless Chrome on the development desktop (NVIDIA RTX 3060 Ti, Direct3D 11), production build.

| Check | Result |
|---|---|
| `pnpm build` | Passes |
| Console | No errors or warnings in the production build |
| Live model against the Cycles render, same camera and hour | Six regions (board, roof, two walls, deck, water): 0.93 to 1.01 of the render's brightness at 08:24, and 0.92 to 1.14 at 17:12 |
| Where it differs on purpose or by limit | Window glass is darker live (no reflections); the shadow on the page is lighter than the render in the morning, so the text over it stays readable; shadow edges are evenly soft, where the render's widen with distance |
| 1425 by 900 with the sun playing | 60 frames a second, 16.7 ms mean, no frame over 20 ms |
| 390 by 844 phone viewport, CPU slowed 4 times | 60 frames a second, no frame over 20 ms |
| With the 60 frame cap removed | 0.49 ms a frame at 1425 by 900 while the shadow map redraws every frame |
| First load, whole page | About 1.1 MB: scripts 225 kB, images 717 kB, model 95 kB |
| Sideways scroll at 390 and 1440 | None |
| Dial | Plays by itself; dragging or arrow keys set the hour and stop the play; Play resumes |
| Seasons | Winter runs 08:23 to 15:37 on the dial, summer 05:25 to 18:35 |
| Reduced motion | The sun holds at 08:24, the dial still works, nothing is hidden waiting for a reveal |
| WebGL switched off | The homes and the rest of the page show; the dial is disabled and says why; the error is logged |

Not measured on a real phone. With the cap removed, 13 of 8,120 frames ran over 20 ms and I do not know why; with the normal cap none did.

To run the checks again, serve the build with `pnpm preview --port 4318`, then
`node check/browser-check.mjs <folder for screenshots> http://localhost:4318/ <scenario>`
with `look`, `phone`, `dial`, `reduced`, `perf`, `match` or `fallback` (set `CHROME_FLAGS="--disable-3d-apis"` for the last).
`python check/compare.py <live png> <blender png>` prints the region comparison.

## To rebuild the assets

```bash
blender -b --python bake/houses.py -- hero <work folder>
blender -b --python bake/houses.py -- stills <work folder>
python bake/pack_assets.py <work folder>
```

`bake/daylight-homes.blend` opens the hero model with its sun, sky and camera.

## Not done yet

- A test on a real phone, and a recorded clip for posting.
- Reflections on glass and water: there is no environment map.
- Light bounced from sunlit ground is one uniform fill, not baked per hour.
- The camera only drifts and follows the pointer. It has no move of its own on scroll.
- The reference's testimonials and journal sections were left out; this page is shorter.
- The review pass from the short-craft table (audit-ai-design-slop, review-animations, red-negation-loop).
- Recovery from a lost WebGL context.
- "Book a viewing" leads to the homes section; there is no booking flow.
