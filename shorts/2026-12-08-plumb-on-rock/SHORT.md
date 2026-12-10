# Plumb On Rock

- **Date:** 2026-12-08
- **Concept:** The weight step of the Plumb app, with the bend slider, on an iPhone in a product mockup. Versions 1 to 6 render the mockup in Blender. On 2026-12-09 she chose a mockup photograph instead (ls.graphics' iPhone 17 Pro preview), and the film is made in it.
- **Reference:**
  - Versions 2 to 6 follow an ls.graphics "iPhone 16 Pro Mockup Devices" image shared in chat: a black titanium phone wedged, tilted, between two dark grey rock masses.
  - Versions 4 to 6 also follow a lighting and lookdev plan for that image, shared in chat. Version 6 follows a second critique and plan, also shared in chat, where measurements of the reference agreed with it.
  - Version 1 followed a product shot shared in chat: an iPhone on dark rock, lit from behind by shafts of white and violet light. Its designer is unknown.
- **Principle:** grey stone, so the screen's volt is the only colour in the picture.
- **Technique:**
  - The screen is a React page, photographed at the phone's resolution.
  - Blender 5.2 scripts build the scene and render it in Cycles.
  - From version 4 the rock is scanned cliff (Poly Haven, CC0), shrunk to tabletop size. In version 5 it forms two 3D masses with a crevice between them. In version 6 the phone is wedged in that crevice, and the light is low-key.
- **Skills used:**
  - `short-craft`, to choose the others.
  - `design-taste-frontend`, for the screen.
  - `stitch-design-taste`, for the Stitch design system in `stitch/`.
- **Credits:** listed at the end.
- **Live:** not deployed.
  - Current, her choice on 2026-12-09: the film in the mockup photograph, `third-party/plumb-on-ls-graphics.mp4` (1700 by 1274, an 11.5 s loop), and its still, `third-party/plumb-on-ls-graphics-draft.png`. `third-party/` is ignored by git, and posting either needs the pack's licence.
  - The rock versions below are not used from 2026-12-09 on, at her call.
  - Version 6: `renders/v6-crevice.png` (2400 by 1800) and `renders/v6-crevice.jpg`, with the step 3 screen.
  - The earlier films: `captures/plumb-weight-rock.mp4` (1920 by 1440) and `captures/plumb-weight-screen.mp4`, 11.5 s loops.
  - Version 5: `renders/v5-crevice.png` and `.jpg`.
  - Version 4: `renders/v4-cliffs.png` and `.jpg`.
  - Version 3: `renders/v3-walls.png` and `.jpg`.
  - Version 2: `renders/v2-walls.png` and `.jpg`.
  - Version 1: `renders/v1-shafts.png` and `.jpg`.

## The screen

`src/` is one iPhone 16 Pro screen, 393 by 852 points. `check/screen.mjs` photographs it at 3x (1179 by 2556), with `HOLD=1` holding the knob down. The current photograph is `renders/v6-screen-weight.png` (step 3 of 6, as the version 6 still and the films show). Earlier stills used `renders/v5-screen-weight.png` and `renders/v3-screen-weight.png`.

From version 3, the screen is the onboarding step that asks for your weight, laid out as in the version 1 reference:

- The phone's own parts: the status bar, the Dynamic Island with its lens, and the home bar.
- A back button, with six progress segments on the same row, from the middle to the right margin. Weight is the third question, so three segments are lit (one, before 2026-12-09).
- "What's your weight?" in Geist semibold, with one line under it: "It sets the starting point for your calorie plan."
- A kg/lb switch, then the bend slider at 75 kg, standing on the screen itself with no card behind it.
  - The switch works. Its lit pill slides under the chosen unit in 300 ms.
  - It is one slider for both units: the knob keeps its place and only the numbers change, fading in over 260 ms (75 kg is 165 lb). The labels read 60 to 90 kg or 132 to 198 lb.
  - The slider moves in kilograms throughout (`shownAt` in `src/slider/geometry.ts`; the controller's `setUnit`).
- The volt Continue button.
- A fine dot grid behind the top of the screen only. In version 5 it fades out by the end of the line under the question, at 218 points; before that it ran to 471.

Earlier screens:

- **Version 2** held the slider and nothing else. That was a misreading of "only the slider": the ask was no card behind the slider, with the rest of the step kept. It is kept as `renders/v2-screen-slider.png`.
- **Version 1** had the slider in a card lit from behind. It is kept as `renders/v1-screen-card.png`.

## The film

Three films, 11.5 s at 60 fps. Each ends where it starts, so it loops:

- the knob pressed at 75 kg, dragged down to 71, up to 80, settled on 78 and released;
- lb tapped: the pill slides and 78 kg turns into 172 lb, with the knob unmoved;
- dragged to 163 lb and released;
- kg tapped (74 kg), and a nudge back to 75 kg.

Files (`captures/` and `third-party/` are ignored by git):

- `third-party/plumb-on-ls-graphics.mp4`: the screen in the ls.graphics photograph, 1700 by 1274. She chose this one on 2026-12-09.
- `captures/plumb-weight-screen.mp4`: the screen alone, 786 by 1704.
- `captures/plumb-weight-rock.mp4`: the screen on the phone in the version 6 scene, 1920 by 1440. Not used.

How they are made:

1. **Screen frames: `node check/film.mjs capture <dir>`.** The page runs on a virtual clock: `performance.now`, `Date.now`, timers, animation frames, every CSS transition and Web Animation, and event time stamps (the slider measures drag speed from them). The input is real DevTools mouse events through the app's own handlers, so the springs, the held knob and the unit fade are the app's. 690 frames took 76 s.
2. **The picture the screen goes into:**
   - The photograph: `bake/swap_screen.py`, given a film directory, writes `plate.png` (the photograph cut to even sides), `matte.png` (the alpha its still was laid with) and `quad.json` (the fitted corners). See the next section.
   - The rock scene: `crevice.py ... plate` renders it without grain, `crevice.py ... matte` renders everything black but the display, which glows white, and `bake/screen_quad.py` projects the display's four corners through the camera.
3. **Compositing: `bake/mock_video.py`.**
   - It shrinks each frame (Lanczos) to 1.5 times the width it lands at, warps it onto the display's quadrilateral and shows it through the matte.
   - The rock film gets fresh monochrome grain on every frame; the photograph film gets none, to match its still.
   - This is exact because the screen neither reflects nor lights anything in the picture.
4. **Encoding:**
   - The photograph film: `bake/encode_film.py`, run in Blender, encodes with x264 through Blender's own FFmpeg, at constant quality 16 and the slowest preset. 690 frames took 19 s.
   - The two earlier films: `node check/film.mjs encode <dir> <out.mp4>`, H.264 with WebCodecs and `mp4-muxer` in headless Chrome.
   - `node check/film.mjs verify <out.mp4>` plays a file back and saves a decoded frame.

What it took:

- **The matte:** without it, the film's screen was pasted over the rock that crosses in front of the display's lower right corner, and erased that depth cue. The matte keeps the rock in front, with the plate's own depth of field on its edge.
- **The checking server:** it served the MP4 as an image at first, so Chrome showed no video. It now sends the right media types and byte ranges.
- **The encoder:**
  - Headless Chrome offers no hardware H.264 encoder here, even running on the RTX 3060 Ti. Its software encoder takes variable or constant bitrate, but no fixed quantizer.
  - At the default 12 Mbps it measured 37.5 to 38.5 dB against the frames (1.92 MB), and smoothed away the screen's faint dot grid and the faded end labels. Constant bitrate gave the same bytes.
  - At 40 Mbps (2.66 MB) the frames after the first reached about 43 dB and kept the dots, but the first frame stayed at 38.5 dB: a dip at every loop start.
  - x264 at constant quality 16 holds 46.2 to 47.7 dB on every frame checked, the first included, and 47.9 to 50.5 dB on the screen's brightness, in 3.28 MB.
  - The screen's colour stays near 39 dB, because 4:2:0 colour alone, with no compression at all, measures 38.8 to 40.3 dB there (the volt edges). Every H.264 file has that ceiling.
- **The edge band:** pixels up to 3 px outside the new screen reach grey 151. Enlarged, the four corners show they are the titanium rim, with the bezel intact, and no sliver of the old screen.

## The screen in a mockup photograph

`bake/swap_screen.py` lays the screen photograph onto the phone in a mockup photograph:

1. It takes four rough corner guesses.
2. Along the middle of each display edge, it finds where the black bezel turns into the lit display, fits a straight line, and intersects the lines. On ls.graphics' iPhone 17 Pro preview, the four edges fitted with at most 0.22 px of error.
3. It shrinks the screen with a Lanczos filter, so the text does not alias.
4. It warps the screen onto the quadrilateral with the display's rounded corners, overlapping the found edges by 1 px.

```
python -I bake/swap_screen.py <mockup photo> renders/v6-screen-weight.png <out png> TLx,TLy TRx,TRy BRx,BRy BLx,BLy [film dir]
```

On ls.graphics' preview the guesses are `914,244 1184,360 714,974 434,832`. The film, from a folder of captured screen frames:

```
python -I bake/swap_screen.py third-party/ls-graphics-iphone17-preview.png renders/v6-screen-weight.png <still png> 914,244 1184,360 714,974 434,832 <film dir>
python -I bake/mock_video.py <film dir>/plate.png <film dir>/matte.png <film dir>/quad.json <screen frames> <frames> 0
blender -b --factory-startup --python-exit-code 1 --python bake/encode_film.py -- <frames> <absolute path>/third-party/plumb-on-ls-graphics.mp4 16 60
node check/film.mjs verify third-party/plumb-on-ls-graphics.mp4
```

On 2026-12-09 she asked for this route: a professional mockup photograph with our screen in it. The same day she chose it for the film over the rock scenes.

- The draft, `third-party/plumb-on-ls-graphics-draft.png`, and the film, `third-party/plumb-on-ls-graphics.mp4`, use ls.graphics' preview of their paid "iPhone 17 Pro Mockup" pack (from $49).
- That preview is only for a private look. Posting needs the pack's licence, whose smart-object files take the screen directly.
- `third-party/` is ignored by git.

## The render, version 6

The scene is in `bake/crevice.py`. It grew out of version 5, and the next section describes version 5's settings. It imports version 4's helpers from `bake/cliffs.py`: the noise, the scans, the backdrop, the grade and the camera. Units are centimetres.

A critique of version 5 said the phone floated in front of a rock wallpaper, the rock looked like clay, and the light was flat and frontal. Each point was measured against the reference before anything changed:

- **Light, partly right.** The critique claimed 60 to 70 % of the reference's rock is near-black; it is 51.5 %. But version 5's mid-tones were too bright (middle tone 42, upper quarter 79, against the reference's 36 and 63) and its highlights too dim.
- **Gap, half right.** The critique said the gap was too wide above the phone; it measured within 0.02 there. Below the phone it was too wide: 0.35 to 0.70 of the width, against 0.42 to 0.645.
- **Tilt, right.** The phone's left edge leaned 13 degrees in the picture, against the reference's 9.0.
- **Not applied:**
  - AgX and screen glow 2 to 3: AgX turned the volt olive in version 4.
  - A reflection card on the screen: she asked for no reflection in it.
  - The phone at 55 % of the frame: the reference measures 67 %.
  - An HDRI or fill to remove: there was none.

What changed:

- **Wedged:** the right rock stands 2 cm further forward, and a knob of rock at its foot steps 1.8 cm into the gap and 1.5 cm towards the camera.
  - The knob runs between z = -6.55 and -8.5: under the Continue button's bottom edge (-6.45), round the phone's lower right corner (about -7).
  - It crosses in front of that corner and against it, covering about 6 % of the phone's width. The button's volt pixels did not change: 8,710, against 8,698 with nothing over the screen.
  - Up the rock, UVs follow the surface's own length, so the knob's top gets its share of the scan, not a smear.
- **Gap:** both rocks' lower parts lean in, the left by 0.25 cm and the right by 0.167 cm per cm below mid height.
- **Pose:** a roll of 7 degrees, not 11. The phone's left edge now leans 9.3 degrees, against the reference's 9.0.
- **Low-key light:**
  - The key sits high above the rocks on the left, level with their depth, not in front.
  - A large weak front fill on the rocks alone (100 by 100 cm, unseen in reflections) holds detail in the shadows.
  - The gap spot is stronger, for bright edges on the right rock's side.
- **Stone:**
  - Blotches of ±15 % a few centimetres across, and pale mineral flecks half a millimetre across.
  - Ridges lifted by up to 40 % and 0.15 less rough, so they catch light in points.
  - The normal map at 1.5, and tiny cells added to the bumped grain.
  - The right rock takes the scan in its natural orientation (turned 10 degrees, not 90), from another part of it. Turned 90 degrees, the scan's smooth gradients ran up the rock as wax-like flows.
- **Lens and grade:**
  - f/4.5, so the knob in front and the far inner faces soften.
  - The vignette keeps 60 % in the corners and is heavier at the bottom.
  - Monochrome film grain is added to the saved picture: 1.5 % of white.

## The render, version 5

Version 5 was rendered by `bake/crevice.py` before version 6's changes: the phone's pose from version 4 (roll 11 degrees), the right rock 2 cm further back with no knob, the scan turned 90 degrees on it, the key high on the upper left and in front, f/5.6 and no grain.

Version 4's walls faced the camera squarely and read flat, like a photograph of rock. Version 5 builds each rock as a mass:

- **Plan:** seen from above, each rock's front runs in from beyond the picture's side, rounds a corner, and its inner face runs about 30 cm back beside the phone.
  - In the picture, perspective shows that inner face as a strip receding into the dark, so the phone sits inside a crevice.
  - The far ends of the inner faces are placed where the reference's gap runs: from 0.507 to 0.738 of the width at the top, and from 0.415 to 0.636 at the bottom.
  - The right rock's side shows as a strip about a tenth of the picture wide, as in the reference.
- **Fronts:** both fronts turn towards the key on the upper left, as the reference's lit faces do.
  - The left rock bulges towards the camera at its corner by the phone. Its inner face, turned from the light, falls dark beside the phone.
  - The right rock's front and inner face both face left, into the light.
- **Rock:**
  - The scan's height pushes out along the plan's normal, and UVs run along the plan's length, so the scan wraps round each corner without a seam.
  - The grid has one point every 0.1 cm, and each rock leans and breaks with height.
  - On the right rock the relief is averaged over 9 rows up the rock (0.9 cm), so sheer steps become ramps.
- **Stone, grittier than version 4's:**
  - The scan's grey has its contrast raised by 0.35 before it is darkened.
  - Crevices are darkened by the scan's AO raised to the power 1.8.
  - Convex ridges are lifted by up to 35 % by the mesh's pointiness.
  - A fine grain is bumped over the normal map.
  - Roughness runs 0.85 to 1, with low gloss: a sharper gloss read as wet coal.
  - Sheer step faces, where the UV-mapped scan smears, take a dark grain read from world position instead, and the normal map fades out there.
- **Screen:** no reflection in its glass (specular and coat set to 0), so no rock shows in it. It still lights nothing and shows in no gloss.
- **Lamps:**
  - The key: high on the upper left and a little in front, linked to the rocks and the phone.
  - The gap spot: from behind on the left, onto the right rock's inner face.
  - The back light on the backdrop, and the phone strip for the left titanium edge.
- **Camera:** as version 4 (90 mm, 76 cm, 4:3), at f/5.6, so the far parts of the inner faces soften.

To render: as version 4, with `bake/crevice.py` and the current screen photograph.

### What it took

- **Turned the wrong way:** first the left rock's front turned towards the gap, so it faced away from a key on the left, and the rock measured 7 of 255. The front was turned the other way, towards the light.
- **Crushed to black:** Blender's Brightness/Contrast pivots at 0.5. Applied after the stone was darkened, it pushed the left rock to black. Contrast now comes first, then the darkening.
- **Smears:** the scan's fracture steps are sheer. A step falling between two grid rows made a shelf with the scan smeared across it.
  - Sampling the height coarser did not help, and neither did fading the relief at the rock's hidden far end. Both were tried and removed.
  - What helped: a UV-free dark grain on sheer faces, and averaging the right rock's relief up the rock.

## The render, version 4

The scene is in `bake/cliffs.py`. The phone comes from `bake/parts.py`. Units are centimetres.

- **Rock:**
  - Both walls use the Poly Haven scan "Marble Cliff 03" (5.7 m of cliff with blocky fractures and strata).
  - `bake/fetch_scans.py` downloads it into `scans/`. Git ignores that folder, and the script checks each file's MD5.
  - Each wall is a grid with one point every 0.08 cm. The scan's height map (4K EXR, read at 2048) pushes the grid towards the camera, and its colour, AO, roughness and normal maps are laid on through UVs.
- **Shrinking:**
  - The left wall's tile is 50 cm, turned -12 degrees so the strata tilt, with 12 cm of relief.
  - The right wall shows another part of the same scan, 40 cm, turned 90 degrees so its fractures stand upright, with 8 cm of relief.
  - A 5.7 m cliff at 40 to 50 cm makes its fractures look huge beside the phone.
- **Stone:** the scan's colour, made fully grey and darkened (0.23 on the left, 0.62 on the right), multiplied by the scan's AO. Roughness comes from the scan's map, from 0.75 to 0.95. The normal map runs at strength 1.2.
- **Edges:** the broken-line edges of version 2, placed where the reference's gap is.
  - The right wall stands in front of the phone.
  - A bite in its edge, at the height of the phone's lower right corner, makes the rock cross in front of that corner, as in the reference. The Continue button stays clear.
- **Phone:**
  - It is tipped back 8 degrees, its top leans 11 degrees to the left, and it is turned 22 degrees so its left titanium edge shows.
  - Its middle sits at 0.528 of the picture's width and 0.53 of its height, and it is 0.67 of the height tall, all measured from the reference.
- **Camera:** 90 mm at 76 cm, 3 cm below the phone, f/8, 4:3.
- **Lamps:**
  - **Key:** a 40 by 15 cm soft box high above the gap, a little in front. It is linked to the walls and the phone.
  - **Back light:** a 30 cm disc, with a 60 degree spread, on a matt #3A3A3A backdrop 60 cm behind. It makes the dark glow in the gap.
  - **Gap spot:** from behind on the left, onto the right wall's side facing the gap.
  - **Phone strip:** an 8 by 60 cm strip at camera left. It lights the phone alone and is unseen by the camera: one thin line down the left titanium edge.
- **Screen:** emission 1.0. It is hidden from the other objects' diffuse and glossy rays, so it puts no volt on the rocks.
- **Grade:**
  - Standard view.
  - In the compositor: a faint fog glow above 1.2, and a vignette that keeps 65 % in the corners and is darker at the bottom.

To render:

1. `python bake/fetch_scans.py`, once.
2. Start the screen page: `pnpm --filter ./shorts/2026-12-08-plumb-on-rock dev`.
3. Photograph it: `HOLD=1 node check/screen.mjs <url> <screen.png>`.
4. Render: `blender -b --python-exit-code 1 --python bake/cliffs.py -- <screen.png> <out.png> final`.

### What it took

Where the plan and the measurements disagreed, the measurements won.

- **Key behind the walls:** the plan put the key high behind the right wall. The walls face the camera, so it lit only their backs, and the rock measured under 1 of 255. The key now stands above the gap.
- **Key on the backdrop:** it lit the gap to 90, where the reference's is 15. Light linking keeps it off the backdrop.
- **AgX:** the plan's AgX view turned the volt olive: 156 168 74, where the design is 213 247 73. With the Standard view the screen measures 210 244 72. The lamps give the rocks their contrast.
- **The second scan:** "Marble Cliff 01" (also downloaded) has a height map that is smooth at large scale. At 10 cm of relief it swelled into clay-like bulges. The right wall now uses the first scan, turned.
- **The button:** the right rock first covered the Continue button. The edge moved, then took a bite at the corner's height only. The volt pixels on the screen did not change: 8,689 against 8,687.
- **Spill:** the screen's glow tinted the nearby rock volt, first as diffuse light, then as a sheen in the stone's gloss.
- **Blender's silent failures:** Blender exits 0 when a script fails, and reads a relative image path against the .blend file. Hence `--python-exit-code 1` and absolute paths in both scripts.

## Versions 2 and 3: rock in code

The scene is in `bake/walls.py`: the same layout of two walls, with the rock computed in numpy instead of scanned.

- Voronoi plates at five sizes on a twice-warped grid.
- Fractures along tall cells, and ledges in places.
- A key raking from the left, a key for the right pillar alone, and a 60 mm lens.

Version 2 carried the slider-only screen. Version 3 carries the weight step.

What it took:

- **Boulders:** displaced boulders read as lumpy, sponge-like stones; hard steps showed the mesh as pixel stairs, and smoothed steps looked like wax.
- **Tiles:** uncorrelated plates outlined every cell like a turtle shell.
- **Lamp reflections:** Cycles ignores a lamp's specular factor. An A/B render proved it: the front fill's disc lifted 73,392 screen pixels until the lamp was hidden from glossy rays.
- **Edges:** detail along the bend's normal folded the edges, and fading that detail rolled them like dough.

The rock scored 7.5 of 10 against the reference, which is why version 4 uses scans.

## The render, version 1

The scene is in `bake/shafts.py`, with the phone and stones from `bake/parts.py` and `bake/lib.py` copied forward from Lustre Wallet.

- **Phone:** the phone stands on a group of eleven boulders, each a sphere cut by 14 random planes. The front stone's top is set to 1.95 cm, so it hides the bottom of the phone, as the reference's rock does.
- **Light:**
  - vertical slats painted as a float picture on a backdrop: a white core, pink then violet outwards;
  - light linking for the phone's soft box and the stones' top light;
  - a tight bloom in Blender 5.2's compositing node group.
- **Camera:** 72 mm at (-2.5, -54, 1.8) cm, at f/5.6.
- **What it took:** the titanium side mirrors what lies behind and left of the phone, the reflected view ray. That is why the soft box stands behind and left. At first, bloom spread the white core over the screen; it is now tight.

## Measured

| Check | Result |
|---|---|
| Screen page, step 3 with the working switch | Console clean; photographed at 1179 by 2556 |
| The film's capture | 690 frames at 60 fps in 76 s; console clean; the slider ends at "75 kilograms", where it starts |
| The films played back in Chrome | Rock: 1920 by 1440, 11.500 s, 17.06 MB. Screen: 786 by 1704, 11.500 s, 1.24 MB. Both show 163 lb at 8.28 s, as scripted |
| The film's rock over the screen's corner | The composite matches the plate there, through the matte |
| The photograph film played back in Chrome | 1700 by 1274, 11.500 s, 3.28 MB; x264 (the stream says crf=16.0), H.264 High, level 5.0, 4:2:0. Decoded frames 0, 119, 120, 121, 150, 332, 470, 518, 522, 526, 530, 536, 600 and 689 are each the frame asked for |
| The photograph film against its frames | 46.2 to 47.7 dB over the frame (11 frames). On the screen: 47.9 to 50.5 dB in brightness (14 frames), 38.6 to 40.0 dB in all channels, against 38.8 to 40.3 dB for 4:2:0 alone. Colour shift under 0.2 levels |
| The same frames through Chrome's encoder | 12 Mbps: 37.5 to 38.5 dB, 1.92 MB, the dot grid smoothed away. 40 Mbps: about 43 dB after the first frame, 38.5 dB on the first, 2.66 MB |
| The photograph film's still and loop | The refit reproduces the approved draft to the pixel; the last frame equals the first |
| Screen page, version 5 | Console clean; photographed at 1179 by 2556; dots end at 207 points, in an empty strip, against 471 before |
| Build | Passes |
| Version 6: rock tones (grey 0 to 255, rock bands) | Below 15 % of white: 51.6 %, against the reference's 51.5 %. Quartiles 14, 36, 65 against 17, 36, 63. Brightest 5 % from 118, against 133 |
| Version 6: the phone's left edge in the picture | Leans 9.3 degrees from upright, against the reference's 9.0 |
| Version 6: left rock, right rock, whole picture, gap (means) | 34, 58.5, 40.2, 19.0; against 40, 54.5, 39.1, 15.1 |
| Version 6: the volt on the screen | 211 245 73 over 34,466 pixels; the knob over the phone's corner hides none of the button |
| Version 6: the rock's colour (saturation of rock pixels brighter than 40) | Mean 0.69; 99 % at 5 or below |
| Version 6: grain | Standard deviation 4.6 grey levels on a flat patch of the gap |
| Version 5 final render | 2400 by 1800, 512 samples, 33 s on the GPU (OptiX) |
| Version 5: the gap at the top middle (mean) | 18.1, against the reference's 15.1 |
| Version 5: left rock (mean, then the brightest 5 %) | 39 and 111, against 40 and 92 |
| Version 5: right rock (mean, then the brightest 5 %) | 61 and 128, against 55 and 160 |
| Version 5: whole picture (mean) | 39.9, against 39.1 |
| Version 5: the volt on the screen | 211 245 73 over 34,397 pixels, against the design's 213 247 73 |
| Version 5: the rock's colour (saturation, 0 to 255, of rock pixels brighter than 40) | Mean 0.54; 99 % at 5 or below |
| Version 4 final render | 2400 by 1800, 512 samples, 42 s on the GPU (OptiX) |
| Version 4: the gap at the top middle (mean) | 16.5, against the reference's 15.1 |
| Version 4: left wall (mean, then the brightest 5 %) | 42 and 114, against 40 and 92 |
| Version 4: right wall (mean, then the brightest 5 %) | 49 and 172, against 55 and 160 |
| Version 4: whole picture (mean) | 37.4, against 39.1 |
| Version 4: the volt on the screen | 210 244 72 over 34,370 pixels, against the design's 213 247 73 |
| Version 4: the rock's colour (saturation, 0 to 255, of rock pixels brighter than 40) | Mean 0.45; 99 % at 5 or below |
| Version 2: the gap between the walls (fractions of the width) | Top: 0.484 to 0.735, against 0.507 to 0.738. Bottom: 0.436 to 0.629, against 0.420 to 0.636 |
| Version 1 final render | 2400 by 1600, 384 samples, 19.5 s |

For versions 4 to 6, the reference is cropped to 4:3 like the render, and both are measured with the same scripts:

- the left band is 5 to 30 % of the width, the right band 80 to 97 %;
- the gap is 56 to 68 % of the width, in the top 2 to 12 %;
- grey levels run 0 to 255.

Version 6 scored against the reference, side by side at the same size, out of 10:

| Dimension | Score | Why |
|---|---|---|
| The brief: the whole step, no card | 10 | Back, progress, question, switch, slider and Continue; dots at the top only; no reflection in the screen |
| Phone and screen | 9.5 | True colours; the thin line down the left titanium edge; tilt within 0.3 degrees of the reference's |
| Light and tone | 9 | The rock's tone spread matches within 3 levels at the quartiles. Its brightest 5 % sit 15 levels under the reference's |
| Depth | 9 | The phone is held in the crevice: a knob of rock crosses in front of its lower right corner, the inner faces recede, the foreground and the far faces soften |
| Composition | 9 | The phone's size, place and tilt and the gap's outline are measured from the reference |
| Rock | 8.5 | Scanned fractures, ledges and strata, flecks and grain. Both rocks come from one scan; the right rock's blocks are rounder than the reference's sharp breaks |

Version 5 scored 10, 9.5, 9 (depth), 9 (light), 8.5 (rock) and 8.5 (composition), but the phone floated in front of the rocks.

## Not done

- **From the second critique's plan:**
  - The volume haze, the ambient-occlusion pass and the sharpening are not added. The picture met the measurements without them; Cycles' own lighting darkens the crevices.
  - The reflection card on the screen is not added: she asked for no reflection in it.
- **Animation:** the plan's optional animation (a camera dolly and the light waking up) is not made.
- **Grade:** the first plan's curves and lens dispersion are not added; version 6 adds its grain. The picture met the reference's measurements without them.
- **Stitch:** the design system and screens in `stitch/` are prompts. The app's screens are not built yet.
- **Posting the photograph film:** it needs the ls.graphics pack's licence. The film's MP4 keeps its index at the end (Blender's FFmpeg settings offer no fast start); an upload does not need it, but a web page streaming the file would.

## Credits

- The version 2 to 6 reference: an ls.graphics iPhone 16 Pro mockup image, shared in chat. Its composition is followed; nothing of it is copied into the render.
- The mockup photograph in the current still and film: ls.graphics' preview of their paid iPhone 17 Pro Mockup pack, shared in chat. Kept in `third-party/`, out of git; a private draft until the pack is licensed.
- The version 4 to 6 lighting plans and the version 6 critique: shared in chat.
- Rock: "Marble Cliff 03" by Amal Kumar, Poly Haven, CC0. "Marble Cliff 01" by the same author was downloaded and tried, but not used.
- The version 1 reference: a product shot shared in chat; designer unknown.
- The bend slider: `shorts/2026-12-08-bend-slider` and its credits.
- Geist, by Vercel (SIL Open Font License 1.1). Phosphor Icons (MIT).
