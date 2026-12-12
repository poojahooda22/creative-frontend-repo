# Prismo Sign-up

- **Date:** 2026-12-09
- **Concept:** The sign-up page of Prismo, a trading-analytics web app. The left half is a working form; the right half is a starry blue panel with floating glass cards (a portfolio card, a candlestick chart, four feature tiles) and a carousel of what's new.
- **Reference:** a Dribbble shot of a sign-up screen for a trading app branded "Credly", supplied as a screenshot (848 px wide inside its browser frame). The shot's link and designer are not identified yet: add both to Credits before posting. Its left half follows Untitled UI's sign-up page.
- **Principle:** rebuild the inner screen as it is, measured part by part, and change only what had to change.
- **Technique:** React 19 and TypeScript. A three.js shader sky, an SVG chart traced from the shot, CSS glass, and 3D icons modelled and rendered in Blender 5.2 Cycles.
- **Skills used:** short-craft, design-taste-frontend, better-accessibility, apple-design, threejs-visual-validation.
- **Credits:**
  - the Dribbble shot's designer (to be added);
  - Untitled UI (form layout and metrics);
  - Inter by Rasmus Andersson, and DM Sans and DM Mono by Colophon (all OFL);
  - Phosphor Icons (MIT);
  - Google's "G" mark, shown as its sign-in guidelines ask;
  - the Trading Masterclass picture: exported by the owner from the reference design's Figma file; its artist is not identified yet;
  - company logos on the dashboard:
    - Simple Icons 16.40.0 (CC0) for NVIDIA, Meta, Tesla, Coca-Cola, BMW, UPS and Mastercard;
    - Font Awesome Free 7.3.1 for Amazon and Microsoft: icons by Fonticons, Inc., CC BY 4.0 (https://fontawesome.com/license/free).

  The logos are their owners' trademarks and only illustrate the demo's market data.
- **Live:** https://prismo-pink.vercel.app (Vercel project `prismo`, a static upload of `dist`).

## What changed from the reference

- **Name.** Credly is a real company (digital badges). A live sign-up form with a password box under its name and `help@credly.com` could be flagged as phishing, so the app is Prismo, with the same spectrum mark.
- **Card owner.** "Rhea Kapur" and "@rhea.trades" replace the shot's placeholder person. Each new name has the same character count as the original, so the text keeps its width.
- **Ticker chips.** The NVIDIA logo became a plain mark.
- **The target tile** is "Goals"; the shot labels two tiles "Strategies".
- **The carousel.** The shot shows slide 2 of 4. The other three slides are written for the other tiles, and the page opens on slide 2.
- **No white beams.** The shot has two white beams across the panel: a long one from the bottom-left corner to the top-right, through the caption, and a short one across the top-left corner. Both are left out; the softer diagonal planes stay.

## How it is built

- **Measured, not eyeballed.** The design frame is 1440 x 960. The form's 360 px Untitled UI column gives the scale: 1440 / 848. Every box, colour and font size was measured from the screenshot with scripts, then checked against our own capture shrunk to the same scale. Comparing rendered text widths showed that the left half uses Inter (the lede measures 205.2 against 205.5 px) and the panel uses DM Sans: the caption title is 24 px semibold (337 against 339 px).
- **Form.** Native inputs with labels, `autocomplete` and `inputmode`. Validation runs on submit with a `zod/mini` schema. The first invalid field takes focus once its error text is committed, and each edit re-checks the form after the first submit. Submitting sends nothing: a valid sign-up shows "Welcome, <first name>" and says it was a demo. "Log in" switches to a log-in form, and focus moves to the new heading.
- **Sky** (`src/showcase/sky`). One full-panel GLSL3 shader on the template's `Stage`:
  - colour profiles sampled down the panel's left and right edges;
  - lighter diagonal planes;
  - the shot's seven shooting stars, which start at their traced positions and keep falling down-left, each coming back at a fresh spot after a short pause;
  - two fast meteors;
  - fixed grain.

  When the panel opens, its diagonal planes come up from the bottom one after another, and every 8 seconds a light runs up them in the same order. The 60 stars traced from the shot (three detections at the panel edge were artefacts and were dropped) are `THREE.Points` that twinkle on golden-ratio phases, dimming to about a third every 2 to 5 seconds. With reduced motion the stage renders one still frame, and that frame is the reference without its beams: planes in place, stars at their traced spots.
- **Chart.** 84 candles traced from the screenshot, column by column: colour, body, wicks, volume. Slots hidden by the BUY and SELL tags were rebuilt from their neighbours. The traced pixels are converted to prices on the chart's own axis, and the moving averages (20 and 9) are computed from those closes.
- **Glass.** The card, chart and tiles are near-black glass. Each one's colour and opacity were solved from two backdrops in the shot, for example the card over the sky and over the chart: about 70% opaque. `backdrop-filter` blurs whatever lies behind.
- **Icons** (`bake/icons.py`). Each icon is modelled from primitives, extrusions and frustums. Each is shot with an isometric orthographic camera and auto-framed: the projected outline is fitted to the box the reference icon fills in its tile. Rendered at 576 px and shrunk to 144 px WebP (72 px at 2x).
- **Layout.** The panel fills the right half, 16 px from the window's edges: 704 x 928 at 1440 x 960, and it follows the window elsewhere. The cards (a 704 x 713 artboard) and the caption scale together by how much of the reference's 704 x 928 fits in the panel, centred. The caption never goes below its full size; when less than the reference fits, the cards shrink into the room above it. The sky cover-fits the panel. Below 1024 px only the form shows, and the showcase chunk (three.js) is never downloaded.

## Commands

```
pnpm --filter ./shorts/2026-12-09-prismo-signup dev
pnpm --filter ./shorts/2026-12-09-prismo-signup build
"C:\Program Files\Blender Foundation\Blender 5.2\blender.exe" -b --factory-startup --python-exit-code 1 --python bake/icons.py -- <out dir> final
node check/shot.mjs <url> <out.png> 1440 960 1 reduce
node check/flow.mjs <url>
node check/frames.mjs <url> 1440 960 2 4 1
node check/textfit.mjs <url> '<json>'
```

## Checks (2026-12-09/10, this machine, headless Chrome)

- `check/flow.mjs`: 20 of 20 pass, on the dev server and on the production build. It covers empty and bad submits, the focus order, the welcome view, log-in and back, the Google note, the carousel (next, dot, wrap-around) and inert hidden slides. No console errors.
- No document overflow at 390 x 844, 360 x 640, 1024 x 768, 1280 x 720, 1366 x 768, 1440 x 700, 1440 x 960 or 1920 x 1080. On windows shorter than the form, the form column scrolls inside itself.
- Frame times at 1440 x 960 and 2x density with the sky animating: 240 of 240 frames at 16.7 ms, worst 17 ms, no long animation frames, the same with the CPU throttled 4x. GPU: RTX 3060 Ti. Not measured on an integrated GPU, an iPad or a real phone.
- 2026-12-10 changes (falling stars, rising lines, faster twinkle, caption scaling): the type check passes, and eight window sizes (1431 x 1030, 1440 x 960, 2560 x 1300, 1920 x 1080, 1536 x 730, 1280 x 720, 1024 x 768, 1440 x 700) show no overflow and no console warnings. Not re-run after them: `check/flow.mjs`, the frame times, the production build, and a frame-by-frame look at the new motion (the falling stars, the rising lines and the faster twinkle). The work was paused there.

## Known limits

- The sky draws every frame while the tab is visible, which costs battery on laptops.
- Placeholders are as dim as the reference's, about 2.4:1 against the field. The labels carry the meaning.
- The three.js chunk is 531 KB (144 KB gzipped) for one shader quad and some points. It loads only on wide screens.
