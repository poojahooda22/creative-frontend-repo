# Lustre Wallet

- **Date:** 2026-12-01 and 2026-12-02
- **Concept:** A wallet landing page told in five pinned scenes: iridescent cards, a phone on a cube wall, a tile grid that reshapes, a giant masked word and an email sign-up
- **Reference:** a 15-second motion concept for a wallet site called "swapie", seen on Pinterest: https://www.pinterest.com/pin/358106607886258436/ (pin title "UX/UI Design"; the pin links to instagram.com/web.design.trends). The original designer is not confirmed yet: one web search for the name and headline found nothing, and a later study of the reference names Arestov Design (see Credits).
- **Principle:** every scene change is a curtain. The next scene is already in place behind the screen, fixed, and an edge rises to uncover it. Nothing scrolls past; things are revealed.
- **Technique:** one pinned stage with five stacked scenes; curtains made of two opposed transforms, driven by one GSAP timeline whose time is the scroll position; Lenis smooth scrolling run from GSAP's clock; CSS transitions for what each scene does by itself; a 32-frame card film rendered in Blender with a focus pull; 3D cards posed from edge directions measured on the video; app screens drawn in React and photographed onto Blender phones; a blend-mode mask for the giant word, which is drawn as a thin face with a heavy round outline; an auto-play mode timed to the video
- **Skills used:** short-craft, design-taste-frontend, emil-design-eng and scroll-scene-orchestration (for the Lenis and GSAP bridge); in the third pass animation-principles, for the long settle and the stagger
- **Credits:** layout, scene order, motion and colour follow the reference. The brand ("lustre"), the wording, the names and the figures are invented here and live in `src/content.ts`; the one exception is the two words "Our Waitlist", which are the reference's and as plain as a label. All 3D artwork is made for this page with the scripts in `bake/`; none is taken from the video.
- **Live:**

## The page and its three other views

| Address | What it is |
|---|---|
| `/` | The page. Scroll through the five scenes. |
| `/?tour` | The page scrolls itself at the pace of the reference video (about 15 seconds). |
| `/?frame` | The auto-play inside a panel on a pale backdrop, in a square picture, as the reference video presents its site. For recording a clip. `/?frame=scroll` leaves the scrolling to you. |
| `/?faces` | A tool, not a page: the card faces and app screens laid flat, to be photographed for the 3D renders. |

## What matches the reference and what does not

| Part | Here |
|---|---|
| Scenes and their order | The same five: card hero, phone on the cube wall, tile grid, waitlist picture with the giant word, sign-up |
| Motion | The same: cards arrive out of focus, the headline resolves out of asterisks, each scene is uncovered by a rising edge while it stays still, the phone's cards swipe, the tiles trade places, the word slides left with the picture inside its letters, an address types itself and the button turns black |
| Timing | The auto-play was set against frames of the video taken every 0.1 s and compared at 21 moments. It is within about 0.1 to 0.2 s of the video throughout. |
| Type | Outfit, light and bold together. The reference's face is close to Gilroy, which is not free; Outfit was chosen after setting it and Urbanist beside a crop of the reference headline. What is printed on the cards is Urbanist: its heavy digits outline cleanly, which Outfit's do not. Neither face has the crossed zero the reference's card numbers have, so each zero on a card carries a drawn slash. |
| Colours | Page `#F8F9FD`, backdrop `#E6E7EB`, ink `#1D1E25`, measured from the frames |
| 3D artwork | Remade. The cards, the cube wall, the two phones and most of the glass pictures are our own Blender renders. The pictures on the white card and the ring card are flat shapes with soft gradients, so they are painted (`bake/plates.py`) to the reference's layout with colours sampled from it. The white card's edges were placed from pixel columns of two still frames; the ring card is only seen while the carousel moves, so its shapes were read off one enlarged frame (good to about 1% of the card's width). The top card's two pictures (the cube block and the window beside it) were laid out on the reference's top card flattened, and their colours set on our lit fan flattened the same way (see the fourth pass below). |
| Card faces | Laid out from enlarged frames: where the name, the number and the outlined figure sit was measured on the reference and is written in `src/ui/card.css` as shares of the card's width. The pearl and the hatching are part of the printed picture; nothing stands on a card. |
| Brand and wording | Different: "lustre" and our own sentences at about the same lengths |
| App screens | Our own, with invented people and services. The reference shows real brand logos and photographs of faces; this page uses neither. |
| The cut to the giant word | The reference cuts hard. Here the picture burns out to the page colour around the letters over a short stretch of scroll; at the auto-play's speed it reads as a cut. The word itself is measured from the reference: an even stroke 97 units thick with round ends, 544 units tall, about 2,150 long. |

## How it is built

- **The stage.** `src/story/` holds it. The page is one block 7.6 screens tall with a stage pinned inside it. `useStory.ts` turns how far the page is scrolled into a position `s` between 0 and 6.6 screens, sets that as the time of one paused GSAP timeline (`timeline.ts`), and derives three flags for each scene: rendered, visible, and "has had its cue". All the numbers are in `timing.ts`.
- **Smooth scrolling.** Lenis smooths the wheel and touch scrolling. It does not run its own frame loop: GSAP's ticker calls it, and the timeline's time is read from Lenis's own scroll position in the same tick, so the curtains never trail the scroll (measured: no gap in 91 samples of a 700 pixel glide). GSAP's lag smoothing is off, because it would move the timeline away from the scroll after a slow frame. The auto-play and reduced motion do not use Lenis.
- **Curtains.** A scene's frame slides up from below while the scene inside it slides down by the same amount, so the scene stands still on the screen and only its edge moves. Both moves are transforms.
- **Inside a scene.** When a scene gets its cue it sets `data-on`, and CSS transitions with staggered delays do the rest; scrolling back takes the cue away and they reverse. The carousel, the tile reshaping and the typed address run on timers that stop when the scene loses its cue.
- **Layout.** Two drawings, switched at a square screen (`max-aspect-ratio: 1/1`, the same in every stylesheet). Every size in the scene styles is a number of units `--u` (`story.css`).
  - **Wide screens** use the 1400 by 1000 sheet, measured on the reference. One unit is one sheet pixel, scaled so the sheet fits the screen, and the sheet is centred.
  - **Upright and square screens** use a drawing 390 units wide. Its unit fills the screen's width, `min(100cqw / 390, 100svh / 640, max(1.3px, 100cqw / 640))`. It does not shrink the drawing to fit a height, so the drawing is 390 to 640 units wide and at least 640 tall. Each scene holds its parts to the top or the bottom of the screen, and what is between them gives way: on a short screen the fan, the phone on the wall, the phone tile and then the tile columns get smaller, and the hanging cards rise.
  - **Backgrounds.** They are rendered wider and taller than the sheet (2400 by 1160 units) and drawn in their own unit `--pu`, which grows past `--u` only to cover a screen squarer or wider than the picture. What stands on a picture (the phone on the wall, the arrows, the mark on the dark phone) is placed in the same unit, so it stays on the picture.
  - **Floors.** Text never falls under 12 px, the bar has floors, and the bar and the words keep clear of a notch (`env(safe-area-inset-*)`).
- **Pictures for every screen.** The large pictures are saved at several widths (`bake/pack.py responsive`) and offered as a `srcset`, with `sizes` worked out from the stylesheets' units (`src/ui/pictures.tsx`). The two scene pictures are rendered at 4800 px, two pixels per unit, enough for a 4K screen. Upright screens get the middle 45% of them, which is all such a screen ever shows: tablets at that density, phones at up to 1620 px wide (about twice a phone's width, `PHONE_MAX`), because the larger crop made a slowed phone drop frames as the wall rose. The component chooses the crop with the same media query as the stylesheets, instead of a `<picture>` element: React builds an image before it places it in its `<picture>`, so a phone could start downloading the wide file.
- **Hero.** The cards' arrival is 32 frames drawn on a canvas and blended into each other; the frames are small because the cards are blurred in them, and the sharp still takes over at the end. The whole fan then keeps settling for 2.7 s: it starts 29% of the sheet to the right, lower and 16% larger, and eases in on a curve fitted to the reference (a little over quadratic). The headline is revealed word by word, the next word standing as asterisks.
- **Giant word.** Black type on a sheet of the page colour with `mix-blend-mode: lighten`: black lets the picture through, the page colour hides it. Sliding the word is then a plain transform. The letters are the thinnest cut of Outfit with a 75 unit round outline: the outline is the stroke and its round joins are the round ends.
- **Cards.** A card face is markup and CSS (`src/ui/CardFace.tsx`, `src/ui/card.css`) sized in shares of its own width, so one face serves the phone's carousel and, photographed, the 3D cards. The reference's mosaic card appears four times (third in the phone, fourth in the fan, the pair in the hero's corner, one of the two hanging cards); here it is one face used in all four places.
- **Phone.** The phone on the wall is CSS and its screen is live markup, so it stays sharp at any size; the same screen component is reused small in a tile.
- **Reduced motion.** Nothing is pinned: the five scenes become a plain column, each complete and still.

## How the artwork is made

Blender 5.2 runs without a window from scripts. One Blender unit is 100 sheet units.

| Step | Command (from this folder) | Output |
|---|---|---|
| Clay artwork: six card pictures, the headline pill, two capsules, four tiles | `blender -b --python bake/clay.py -- <work>/clay final all` | raw PNGs |
| (Before 2026-12-06) glass artwork and the two painted card pictures | `bake/art.py`, `bake/plates.py` | no longer used by the page |
| Card faces and app screens | `node bake/faces.mjs http://localhost:<port>/ <work>/faces` | PNGs photographed from `/?faces` |
| 3D cards: fan, corner pair, hanging pair | `blender -b --python bake/cards.py -- <work> final fan corner hang` | raw PNGs, clear background |
| The cards' arrival, 32 frames | `blender -b --python bake/cards.py -- <work> fly` | raw PNGs |
| Cube wall, two phones, two tile close-ups | `blender -b --python bake/scenes.py -- <work> final wall wait planned people` | raw PNGs |
| Pack for the page | `python bake/pack.py <work> art`, then `hero`, then `scenes` | WebP in `src/assets` |

`<work>` is any folder outside the repo. Four of the fan's five poses in `bake/cards.py` are solved from three corners of the card read off the reference's settled frame, with the render's own camera; only one corner of the ring card shows, so it is placed between its neighbours. By that solve the cards turn out to stand up to 3.9 units behind one another, which is what gives the wide soft shadows and the soft back cards. `preview` in place of `final` renders small and fast. A change to a card face or app screen means: photograph the faces again, render the cards (and scenes, for a screen), pack.

Four things that cost time and are now written into the scripts as comments:

- An upright picture measures the lens's width along its height. `bake/art.py` places the bars picture with that in mind, and the top card's window uses an orthographic scale of its height for the same reason.
- A plane is a unit square stretched to its size, so a colour sweep across one is scaled in whole units, not hundredths.
- A pale card under a strong lamp renders pure white and loses its print. The card lamp is set so the lit white of a card comes out near 240 of 255.
- The card's own lighting washes a printed picture paler on its way into the fan. A card's picture is judged on the lit fan, not on its face alone, and is set a little stronger than the reference looks.

## Study of the reference

Measured on frames taken every 0.1 s from the 720 by 720 video. The site sits in a panel of 685 by 489 pixels
(columns 17 to 702, rows 114 to 603), so 1.4 to 1.

| Seconds | What happens |
|---|---|
| 0.1 to 1.2 | Hero builds. The headline starts as five grey asterisks and resolves word by word. Cards fly in from the right, large and out of focus, and settle into a fan. The feature row rises from 0.8. |
| 1.0 to 2.7 | The fan keeps settling, slowing all the way. Followed frame by frame on the front card: 13% of the sheet from its place at 0.8 s, 10% at 1.0 s, 4.5% at 1.5 s, 1.4% at 2.0 s, still at 2.7 s. The cards behind it travel further and arrive later. A second pair of cards slides in at the bottom right. |
| 2.6 to 3.6 | The dark scene rises over the pinned hero; its contents do not move. Edge height as a share of the screen: 10% at 2.7, 33% at 2.8, 56% at 2.9, 71% at 3.0, 79% at 3.1, 85% at 3.2, 93% at 3.4, 100% at 3.6. |
| 3.0 to 3.6 | The left lines appear one after another, then the right ones; the phone's cards slide in. The two arrows do not travel in: they fade up where they stand from 3.0 to 3.4. |
| 3.0 to 3.5 | The white card comes down into the phone from the fan, lands to the right of its place, then the row slides left and the ring card follows in; the row of buttons comes down last. |
| 4.0 to 5.5 | Each arrow nods: it lifts about 50 units in 0.3 s (4.0 to 4.2), holds until 5.0, then glides back down more slowly. The coloured mark at the foot of the phone's screen does the opposite: it sinks 21 units while the arrows are up and rises as they come down. |
| 4.3 to 5.7 | The phone's carousel makes one long glide past the second card to the third: 17% of the way at 4.6 s, 54% at 4.8 s, 81% at 5.2 s, and still easing when the tiles arrive. |
| 5.45 to 6.25 | The tile grid is uncovered from the bottom. Each tile opens from about 60% of its size, one after another. |
| 6.7 to 7.2 | Tiles reshape to the second layout in about 0.55 s. Back to the first from 7.7 to 8.15. |
| 8.55 to 9.45 | The waitlist scene rises in two layers: a dark backdrop behind the tiles first, then the picture over them. "Our" is up by 9.0 and "Waitlist" by 9.2, both within a quarter of a second; the white mark is drawn from 9.3 to 9.5 and its shadow copy slides out from 9.45. |
| 9.9 to 11.0 | Cut to the giant word with the scene inside its letters, between 9.9 and 10.0. The word does not change size. It slides left with a strong ease-out: 82 units in the first tenth of a second, 196 at its fastest (10.2 to 10.3), 38 by 10.8. From 10.85 the letters fade. |
| 11.0 to 14.9 | Sign-up. "Enter", "your" and "mail" appear one after another from 10.9 to 11.2. Two capsules slide in, cards come down from the top edge, the input slides in from 11.8, an address is typed from 13.5 and the button turns black. |

Layout in sheet units: headline 70, light 300 with bold 650, letter spacing about -0.04em. Phone on the wall 559
wide with its foot at 856. Tile columns at x 74, 462 and 962, widths 357, 469 and 364, radius 42. The grey arrows
are 356 wide with the top of their arms at 846 at rest and 796 when lifted, a stem about 47 wide and a tip that
runs off the bottom of the screen. The giant word: letters 97 thick, 544 tall from 229 to 773, the word about 2,150
long, sliding about 870 in all.

## Measured on 2026-12-02, after the third pass

Headless Chrome on the development desktop, production build served locally. No real phone was used.

| Check | Result |
|---|---|
| `pnpm build` | Passes. Script 374 kB (130 kB gzipped), styles 53 kB (14 kB gzipped). The script grew by 20 kB because the five small portraits are carried inside it |
| Whole built site | 1.81 MB: 17 pictures 589 kB, 32 film frames 584 kB, fonts 178 kB |
| Console | No errors or warnings, on the page, the auto-play, the phone size and reduced motion |
| Against the reference | Auto-play compared with the video side by side at ten moments (0.9, 1.6, 2.6, 3.1, 4.5, 6.1, 7.5, 10.5, 12.0, 13.6 s) and the hand-over at 3.2, 3.3 and 3.4 s; the fan laid over the reference's at 2.6 s; the three phone cards, the two painted pictures and the Card Studio tile compared in enlarged crops |
| Fan, laid over the reference's settled frame | The five cards lie over the reference's. Four poses are solved from three corners each, read off that frame; the ring card's from one corner and the slope of an edge |
| Carousel | Its position was read every 0.1 s on the built page: within 0.04 of a card of the reference from 5.1 s on, and up to 0.1 of a card ahead at its fastest (4.6 to 5.0 s), which is about 0.03 s |
| Hand-over into the phone | Read every 0.05 s on a reload: the first card comes down from 3.0 to 3.3 s, the row slides from 3.15 to 3.55 s, the buttons arrive from 3.3 to 3.5 s; the reference's card lands at 3.2 s and its row has slid by 3.4 s. On a first load the long frame at 3.2 s hides most of the drop |
| Headline | Whole at 0.94 s; the reference's at 0.9 s |
| Arrows and centre mark | Read every 0.1 s: the arrows lift 50 units while the mark sinks 4.07% of the screen's width (21 units), on the same beat, every 2.6 s |
| Smooth scrolling | `html` carries Lenis's class; the wall's curtain equals the scroll position through a 700 pixel glide |
| Frame times, 1400 by 1000, reload | 869 and 870 of 870 frames in 14.5 s of auto-play in two reloads; one frame of 33 ms in the first, none over 30 ms in the second |
| Frame times, first load in a browser started fresh | 798 and 799 of 870 frames in two runs. Frames of 83 to 234 ms in the first second, one of 300 to 367 ms the first time the wall appears, one of 83 to 133 ms when the tiles appear. They do not recur on a reload. Decoding each scene's pictures ahead of its curtain was tried and did not shorten them, so it was taken out; the cause is not found yet |
| Phone size, 390 by 844 at 2x, processor slowed 4 times | The auto-play runs through with no errors; captured at four moments and looked at. Frame times were not measured again at this size |
| Sideways scroll | None at 1400 wide, on the page and with reduced motion |
| Keyboard | At the top only the Waitlist button can be reached. It scrolls to the end and puts the cursor in the email field |
| Form | A wrong address is refused with a message and marked invalid; a right one is answered "You are on the list." Nothing is sent anywhere |
| Reduced motion | Five still sections in a column, 5 screens tall; no smooth scrolling, no timers |

## Scored against the reference

Sixteen criteria, each from 1 to 10, judged on the reference's own frames at 0.7, 1.5, 3, 4.5, 6, 7.5, 10.5, 12 and
13.6 s. The reference's scores are the ones given with the brief (aesthetic 9, typography 8, layout 8.5, motion 8.5,
3D cards 9), applied to each criterion of its group.

| Criterion | Reference | Ours | Gap | Where, what is short, and the fix |
|---|---|---|---|---|
| 1 Hierarchy | 9 | 8.5 | 0.5 | 1.5 s: same order of headline, cards and feature row. The pair of cards in the corner stands 10 to 17% of the sheet higher than the reference's and takes more of the eye. Fix: lower the pair and let it drift as the reference's does |
| 2 Typography | 8 | 8 | 0 | 1.5 s: light with bold, tight tracking, as the reference. The face is Outfit, not the reference's. Fix: none without a licence for its face |
| 3 Restraint | 9 | 9 | 0 | 6.0 s: one accent family, nothing added |
| 4 Spacing and grid | 8.5 | 8.5 | 0 | 6.0 and 7.5 s: tile columns, gutters and radii are the measured ones |
| 5 Colour | 9 | 8.5 | 0.5 | 2.6 s: the two painted cards carry the sampled colours; the cube block is pinker than the reference's and the blue of the last card flatter. Fix: whiten the cubes' middle row and give the last card the reference's light blue reflections |
| 6 Easing | 8.5 | 8.5 | 0 | 4.3 to 5.7 s: the carousel follows a curve fitted to the reference; the fan's settle is the fitted curve too. No linear moves |
| 7 Choreography | 8.5 | 8 | 0.5 | 1.0 to 2.7 s: in the reference the back cards close up later than the front one; here the settled fan moves as one piece. Fix: split the still into five card layers and settle each with its own delay |
| 8 Continuity | 8.5 | 8 | 0.5 | 3.0 to 3.4 s: the white card now drops into the phone and the row slides after it, as in the reference; the card is not literally the fan's own, and on a first load a long frame hides the drop. Fix: fly the fan's third card on a path into the phone |
| 9 Timing | 8.5 | 8.5 | 0 | Headline whole at 0.94 s against 0.9 s; holds at 6.1 and 7.5 s match |
| 10 Smoothness | 8.5 | 8 | 0.5 | Reload: 869 or 870 of 870 frames. First load in a fresh browser: frames up to 234 ms in the first second and one of up to 367 ms at 3.2 s. Fix: find what blocks that frame (decoding pictures ahead did not help) |
| 11 Edge quality | 9 | 8.5 | 0.5 | 2.6 s: each card has a three-step bevel that takes a line of light; rendered at twice the sheet. The brightness of that line was not measured against the reference's. Fix: sample the edge on both and set the rim lamp to it |
| 12 Lighting | 9 | 8.5 | 0.5 | 2.6 s: one soft key from the upper left, a rim strip, a weak fill; shadows between cards are wide and soft now that the cards stand apart. Their depth of shade was matched before the cards were moved apart, not since. Fix: sample the shade on the second and third cards again and set the key lamp to it |
| 13 Materials | 9 | 8 | 1 | 2.6 s and 4.8 s: the ring card's glass ring is painted, so it has no true refraction; the cubes are real frosted glass. Fix: render the ring as glass in Blender over the painted ground |
| 14 Cleanliness | 9 | 9 | 0 | 512 samples with denoising, no fireflies, clean edges on a clear background |
| 15 Integration | 9 | 8.5 | 0.5 | 2.6 s: the cards sit on the page colour with no halo; the hero's ground is `#F8F9FD` against the reference's `#F7F6FB`. In the sign-up scene the reference's ground is `#F1F1F5`, about 7 levels greyer than ours. Fix: none unless the palette may change |
| 16 Depth | 9 | 8.5 | 0.5 | 2.6 s: the fan is as deep as the reference's (solved), back cards soft. How soft was set by eye against the frame, not measured. Fix: measure the width of the last card's blurred edge on both and set the lens to it |

The three fixes that would show most: settle the five cards separately (7), render the ring card's glass (13), and
find and remove the long frame at 3.2 s of a first load (10). The scores are my own reading of the side-by-sides,
not a measurement.

## Fourth pass, 2026-12-05: the top card

A written study of the reference (a frame table, a card anatomy and a Blender recipe) was checked against the frames
and against this page. Most of it was already built here, measured every 0.1 s where the study used 0.25 s. Where it
disagrees with the frames:

| The study says | The frames say |
|---|---|
| Backdrop `#DEDFE4` | `#E6E7EB` in the open; `#DEDFE4` is inside the panel's shadow |
| Ink `#23272D` | `#1D1E23`, the darkest 3% of the bold headline line |
| "Waitlist" scales up to fill the frame | A cut between 9.9 and 10.0 s; the word does not change size |
| Submit turns black once the address is valid | It darkens from 13.5 s as the typing starts and is black by 13.8 s, three letters in |

The top card was then rebuilt. Each card of the reference's settled fan can be flattened back into a face with the
pose `bake/cards.py` solved for it: every point of the face is projected through the render's camera onto the mean of
the frames at 2.5, 2.6 and 2.7 s. On the white card this puts the name, the numbers and the expiry where this page
prints them, which checks the method. On the top card it showed a different picture from ours:

- The picture is a band over the card's top 64.2%, not the whole face. Its left 69.2% is a block of frosted glass
  cubes cut off by the band's bottom edge, beside a strip of cobalt; the rest is a window of two glossy bars running
  blue into red, a blue block, printed hatching, a small bead and a clear marble.
- The cubes are white frosted glass. The coral is in a few cubes only: the middle column of the block's left face, low
  down, and less in the first column of its right face. Ours was salmon throughout.
- The block's angle came from its seams: a cube is 140 parts of the card's 1000 across, its rows are 111 parts tall
  (the cells are a little flatter than square), it is turned 42 degrees and tipped 26, and its front top corner is at
  (375, 185). `shot_cubes` moves its camera until that corner lands there.
- The outlined figure is 20cqw high with its top at 49.7cqw, running off the card's bottom edge; ours was 24cqw and
  wholly on the card.

The block and the window were built and tuned live in Blender through its MCP add-on, then written into
`bake/art.py` (`shot_cubes`, `shot_window`), which renders the finals. The hatching is in the 3D scene, so the marble
bends it. The colours were then set by flattening our own lit fan the same way and sampling the same places as on the
reference:

| Place | Reference | Ours |
|---|---|---|
| Strongest coral cell | `#FE7C84` | `#FF909A` |
| Second coral cell | `#FE8D8E` | `#FF8791` |
| Right face, first column | `#FDA8AF` | `#FEB3BD` |
| Top face | `#FEFCFE` | `#FFF0F3` |
| Cobalt strip | `#7CACFE` | `#749FFE` |
| Marble | `#ECBACD` | `#DDC0D4` |
| Card white | `#FEF9FF` | `#F9F4FA` |

After the pass: `pnpm build` passes, script 374 kB (130 kB gzipped), styles 53 kB (14 kB gzipped), whole site 1.82
MB. The fan, the 32 arrival frames and the top card's face were rendered again; the other faces, the pair in the
corner and the hanging cards are unchanged byte for byte. No console errors on the page or in the auto-play. Frame
times were not measured again on the production build.

## Fifth pass, 2026-12-06: three tiles of the grid

Three tiles were compared with the reference at 6.4 to 6.6 s (first layout) and 7.3 to 7.7 s (second), enlarged from the
mean of the still frames, and rebuilt in Blender.

**The partners tile ("+12 banks").** The reference shows stairs: large square panes of blue glass, turned and stacked,
cut off by the tile's right edge, each lower one reaching a little further left, with a thick pale block among them and
a long slab under them all. Ours was a small stack of plates. It is now `shot_stairs` in `bake/art.py`, its own picture
(`stairs.webp`); the last card of the fan keeps `sheets.webp`.

- Measured in sheet units from the tile's top left: the panes' left corners at (236, 96) and (226, 157), the block's
  at (212, 195), a pane under it at (220, 310); the long slab's edge passes (200, 315). The edges leave each corner 26
  degrees up and 34 down, which is square slabs turned 40 degrees seen from 35 degrees above. `stair_slab` places
  each slab so its corner lands on the measured point.
- The picture is the tall layout's shape and hangs from the tile's top edge: both layouts show it at the same size and
  place, the short one its top 252. At every point sampled, the tall layout's colours are the short one's times 0.52
  to 0.56, so its dark sheet is now black at 0.46 (it was navy at 0.3).
- The dark navy wedge at the top right is made here by the corner of one more pane above the tile.

| Place (short layout; final render) | Reference | Ours |
|---|---|---|
| Ground, top left | `#396BE5` | `#3769E4` |
| Ground, middle | `#2158D7` | `#2259D8` |
| Dark wedge | `#1649B5` | `#1C51C9` |
| Upper pane's face | `#4299F1` | `#6AB5FF` |
| Lower pane's face | `#4CB2F9` | `#60BFFF` |
| Gap between the panes | `#0C5CCF` | `#5795F6` |
| Block's front | `#43A2F4` | `#70BCFF` |
| Bottom slab (tall layout, undone) | `#A4DCFF` | `#A3E4FF` |

**The Card Studio tile.** The reference shows a coin: a wide domed face running pink to violet to blue in a pale lip,
an orange glint along the lip's top left, the coin's wall showing along the top right; a second ring at the left, a
peach bar and blue at the right. Ours was a round inside a thick ring. It is now `shot_coin` (the old `shot_blobs` and
`blobs.webp` are gone). The coin is a cylinder with a bulging face inside a torus lip, tipped 30 degrees face down and
turned 12 to the left. Its tip, turn, size and place were set by laying our render over the reference until the face's
outline, the glint and the wall's band lined up (the reference's face spans about 75 to 415 across with its top near
10; its wall is about 40 wide along the top right and narrower down the right). The glint is a thin ring that glows only between
92 and 138 degrees round the lip (a radial gradient decides where). The left ring faces right, nearly edge on, and
leans 28 degrees, which a new `roll` on `coin()` does.

| Place (final render) | Reference | Ours |
|---|---|---|
| Face, high in the middle | `#A781D0` | `#A97DF6` |
| Face, low in the middle | `#F466C8` | `#FF73E2` |
| Face, violet | `#6B78DE` | `#595FF5` |
| Face, deep blue at right | `#1641DD` | `#4352F0` |
| Left ring's face | `#6471F3` | `#9295FF` |

**The planned-payments tile, and the waitlist scene behind it.** The pale flat patch on our phone was concrete: a strip
of the block between the phone and the cube wall, which our closer crop made large. In the reference the phone lies
against the wall and its black glass mirrors it, so the cubes carry on into the screen. Measured, then built in
`bake/scenes.py`:

- The reference's tile is its waitlist picture itself at 0.96 of the size, cut from (407, -46) to (779, 459) of the sheet:
  the picture's bars, words and icons line up there. `scene_planned` now frames exactly that.
- The wall stands on the block against the dark phone's long side, slate (`#232B35`) with crisper edges in this scene.
- The screen's glass is flat-shaded (smooth shading bent the mirrored wall into curves) and mirrors strongly along the
  wall side, fading out by the middle, as the reference's does: a band of mirrored cubes, then black glass.
- The tile no longer needs a dark sheet in its first layout; the picture hangs from the tile's bottom edge, so the phone
  stays still when the tile shortens, as it does in the reference.

| Tile, brightness percentiles 5 / 25 / 50 / 75 | Reference | Ours |
|---|---|---|
| First layout | 6 / 14 / 28 / 61 | 10 / 15 / 50 / 61 |
| Second layout | 3 / 5 / 8 / 19 | 5 / 8 / 8 / 30 |

The three scenes are also in the open Blender file as `lustre-stairs`, `lustre-coin` and `lustre-planned`, built by
the same functions, to look at and adjust. After the pass: `pnpm build` passes (site 1.75 MB); every other art picture
and the cube wall are unchanged byte for byte; the active-wallets tile changed by about one level on average (its light
phone lost the same curved reflection). No console errors in the auto-play at 1400 by 1000 or at 390 by 844. Frame
times were not measured again.

## Sixth pass, 2026-12-06: clay textures and edges

On request, every card texture and the artwork that went with it changed to a new look, taken from four photographs
of bank cards shared as inspiration (Pinterest pins 573223858840809810, 383720830768055360, 934145147723324144,
732116483203068834). They are Coop Pank's cards, printed with that bank's and Mastercard's marks, so nothing was cut
from them: the look was rebuilt in Blender as our own compositions, in `bake/clay.py`.

- **The look:** matte painted clay with a fine stipple: half discs, bowls, crescents, thick rings, balls, thin rods
  and wedges, balanced on one another and standing face on in front of a flat coloured wall, lit softly from the
  top left. Colours sampled from the photographs: royal `#0867AB`, blue `#2A6DBC`, navy `#1D3068`, cyan `#15BED0`,
  salmon `#F2A99E`, cream `#EBD9CB`, frost `#DCE6EA`, steel `#86B3C3`, a small blue `#1578BD`, night `#15244B`.
- **Cards:** each keeps its layout (name, numbers, figure, strip); only its artwork changed, drawn for the space the
  layout leaves. Four take a reference card's arrangement in our own shapes: the front card a salmon bowl and cream
  ball on a navy dome; the ring card a royal ring on cyan; Devan's card a white crescent on a cyan dome; the back card
  a pink arc on navy. Two are new in the same family: Noor's mosaic card (a stack on periwinkle under its strip) and
  the blush card. The phone carousel shows them live; the fan, the corner pair, the hanging pair and the 32 arrival
  frames were rendered again from the new faces.
- **Grid:** the four artwork tiles ("+12 banks", Card Studio, AI Concierge, 3D Insights) have clay pictures drawn for
  their words; the two phone tiles are unchanged.
- **Sign-up page and headline:** the two capsules and the headline's pill are shelves of clay shapes.
- **Edges:** only the bar keeps to the screen's own top corners, on any screen: 16 px from the top (`--bar-top`) and
  `clamp(24px, 3vw, 56px)` from the sides (`--bar-side`), both in `base.css`. Every heading and the rest of each page
  stay on the centred sheet. (For one round the headings also went to the edges; she preferred them centred.) The
  hero's badge, headline and feature row are the one exception: they start where the logo does (`--bar-side-in`, the
  bar's side margin measured from inside the sheet). Measured: logo and column at 56 px on a 1857 by 922 screen, 42
  px at 1400 by 1000.
- **The waitlist picture** fills the screen edge to edge; the white border round it (the reference's) is gone, and the
  picture is moved by the old border's width so its composition stays where it was.
- **Asterisks:** every asterisk on the page (the `Asterisk` mark carries the class `asterisk`) turns clockwise as the
  page scrolls, a full turn per screen and back on the way up: a CSS scroll timeline on the window
  (`animation-timeline: scroll(root block)`), off for reduced motion; browsers without scroll timelines leave them
  still. Measured: 194 degrees at half a screen scrolled, 389 at one.
- **The hanging cards on the sign-up page** were too far apart: the right one now turns 8 degrees clockwise and moves
  12 panel px left and 18 down (`RIGHT_TURN`, `RIGHT_SHIFT` in `bake/cards.py`), so the pair touch at the top and the
  gap narrows, as in the settled reference at 13.2 to 13.5 s.
- **Rig and colour:** one wall, a soft sun from the top left and front, an orthographic camera tipped 9 degrees down. The
  clay's sheen is kept low (specular 0.12): with the default it lifted the dark colours towards grey. Measured, a wall
  renders at about 0.955 of its paint colour plus 0.005 (linear), so paint colours are used as sampled.

After the pass: `pnpm build` passes (site 1.57 MB, script 383 kB, styles 49 kB); no console errors in the auto-play at
1400 by 1000, 1857 by 922, 1920 by 1080 and 390 by 844; at 1920 by 1080 the bar measures 56 px from the sides and 16
from the top, and the hero's headline sits on the sheet at 271 px. Frame times were not measured again.

## Seventh pass, 2026-12-06: motion, the cut card, chips

Asked for: no mouse parallax on the hero; no flash when the cards first arrive; the front card not cut off as it
arrives; a chip and a network mark on every card, as real cards have.

- **No parallax:** the hero's cards no longer follow the mouse. The pointer listener in `Hero.tsx` and the `--px` and
  `--py` terms in `hero.css` are gone, with the "settled" timer that only served them. Checked with the mouse moved
  from corner to corner (`check/browser-check.mjs pointer`): the build from before this pass moved the fan 4.5 px and
  the corner pair 9.4 px; this one moves nothing.
- **The flash:** the film of the arriving cards hands over to the sharp still at its end. Both used to fade at once
  over 260 ms, so half way through each was half see-through and the page showed through the cards. Measured on the
  page (`handover` scenario: every other animation paused, the two fades set to fixed moments): the cards were 32 of
  255 lighter on average 80 ms in (95th percentile 50). Now the still fades in over the last frame, which stays fully
  drawn underneath until the still is opaque: at most 1 of 255, falling to 0. The last frame and the still match
  (mask within 0.0003, colour within 1 of 255), so nothing else moves at the hand-over.
- **The cut card:** the fan's picture and the arrival's frames stopped at the sheet's top edge, but the front card's
  top corner rises 76.5 sheet units above it. That was measured by projecting every vertex, for the settled fan and
  for every frame of the arrival across the shutter, with the lens blur added. The arrival starts the fan lower and
  larger, so that edge came onto the screen and the card showed a flat top. It also showed when settled on phones
  (the cards sit 64 units down) and on screens squarer than the sheet. The fan and the frames are now rendered with
  100 units of headroom above (`HEADROOM` and `with_headroom` in `bake/cards.py`): a taller frame and a lens shift, so
  everything already in the picture keeps its scale and place. Checked: the sheet part of the new fan matches the old
  render (mean alpha difference 0.00000), and the highest card pixel sits 46 px below the new top edge. The page stands
  both on the sheet's bottom edge at full width (`.film__frames, .film__still`), so their own shape puts the extra
  height above the sheet and no number repeats `HEADROOM`. The canvas now takes its size from the frames.
- **The corner pair** is cut by its picture at the right and bottom. It is now held to the screen's bottom right
  corner rather than to the sheet, so those cuts are the screen's own edges on any screen shape. Before, it ended in a
  flat edge 55 px above the bottom of a 1280 by 1024 screen, and in the middle of a phone screen. On phones it now
  peeks in under the feature row.
- **Chip:** every card carries a chip where a real card does. It is a 10.6 by 7.8 mm contact plate, 12.4% of the
  card's width, with its middle 43% of the card's height down. Its pattern and colour were measured on the chips in
  the clay-card photographs (pin 383720830768055360): three pads on each short side, the outer two rounded, an open
  middle, mid tone `#c8c1b5`. Its left edge lines up with each face's column of print, where a real card's plate starts
  about 10.5% in. On the 3D cards the plate is metal: `bake/faces.mjs` measures each chip on the page and writes
  `chips.json`, and `bake/cards.py` makes that rounded rectangle 60% metallic on a colour 15% lighter. In the final render
  it measures a median of 195 of 255, against 193 for the reference chips; fully metallic, in a preview, it was 167.
- **Network mark:** every card carries a disc with the page's asterisk cut out of it, in the place a real card prints
  Visa's or Mastercard's: navy on the pale faces, cream on the deep ones. Mastercard's own mark was not used: it is a
  trademark, and on these cards it would say they are a Mastercard product. Where a face keeps something else in the
  bottom right corner, the mark moves:
  - beside the expiry on Devan's card;
  - at the end of the number's strip on the two strip cards;
  - up the right edge, level with the chip, on the two cards whose outlined figure runs off that corner.
  On the hero's front card, a mark in the top right corner went 31 sheet units off the top of a wide screen; 18cqw
  down, it stays 23 units inside.
- **Re-rendered:** the faces, the fan (2800 by 2200), the corner pair, the hanging pair and the 32 arrival frames (840
  by 660, kept 720 by 566).

After the pass:

- `pnpm build` passes (site 1.64 MB, script 384 kB, styles 49 kB).
- No console errors and no sideways scroll at 1857 by 922, 1280 by 1024, 390 by 844 and with reduced motion.
- Frame times, timed over the 14.5 s auto-play in headless Chrome on the development desktop:

| Run | Result |
|---|---|
| 1857 by 922, two reloads | All 870 frames, none over 30 ms. |
| 1857 by 922, first load in a fresh browser | Stalls in the first second, about 350 ms when the wall first appears and about 150 ms at the tiles, as in earlier passes. |
| 390 by 844, processor slowed 4 times, reloads | About 800 of 870 frames, with 12 to 17 frames over 30 ms in the scroll scenes. The same with the new chips and marks hidden. This size had not been timed before. |

## Eighth pass, 2026-12-06: Cuberto's button hover, Mastercard's mark in one place

Asked for: the hover of Cuberto's buttons on the two buttons, Waitlist and Join; and Mastercard's logo in place of
our own mark, in the same place on every card, as on the four cards of the clay-card reference.

- **The hover:** read from cuberto.com's own stylesheet (the `CtaButton` rules in `/_astro/Footer.Dk3EmcN6.css`) and
  rebuilt with its timings in `src/ui/RollLabel.tsx` and `src/ui/roll.css`. It has three parts:
  - **Stretch:** the pill stretches 2% wide with an elastic overshoot, 0.6 s `cubic-bezier(.34, 5.56, .64, 1)`.
  - **Fill:** a fill with a domed top rises from below, 0.5 s `cubic-bezier(.4, 0, 0, 1)`, the dome flattening over
    0.9 s.
  - **Label:** it rolls up and out while a copy rolls in from below, 0.8 s `cubic-bezier(.16, 1, .3, 1)`.

  It runs only for a mouse or trackpad. With reduced motion only the colours change.
  - **Waitlist:** ink rises on the light bar and white on the dark one.
  - **Join:** black rises while the form is empty. Once Join is black, white rises, with an ink edge so the pill
    holds on the pale page.
  - **The stretch** uses the button's own `scale`, so the Join button's slide-in `transform` is left alone.

  Checked with the `hover` scenario of `check/browser-check.mjs`: each button starts the four transitions, 600, 500,
  900 and 800 ms, and was photographed at 0 to 900 ms. A screen reader gets "Waitlist" once, not twice: the
  rolled-in copy has empty alternative text.
- **Mastercard's mark:** her choice, in place of the asterisk disc. It is drawn as Mastercard draws its symbol: two
  equal circles with centres 0.62 of a diameter apart, `#EB001B`, `#F79E1B` and `#FF5F00`. The 28 px overlap
  measured on the reference's 70 px circles agrees. Measured on the reference's two upright cards against their own
  edges, the logo is 17.4 to 17.5 mm wide, 3.1 mm from the right edge and 3.6 mm from the bottom. Every card now has
  it there: one rule, 20.4cqw wide, 3.6cqw from the right and 4.2cqw from the bottom. The reference's art leaves that
  corner clear, so ours does too:
  - **Outlined figures** (the front card and the ring card): the figure fades out over 8cqw and is gone 2cqw before
    the logo.
  - **The blocks card's** cyan bead moved above the logo, beside the rod's top.
  - **The blush card's** navy dot moved up, and its rod was taken out (`bake/clay.py`).
  - **Devan's** expiry date sits beside the logo.
- **Re-rendered:** the two clay pictures, the faces, the fan, the corner pair, the hanging pair and the 32 arrival
  frames.
- **The sign-up star** came in on a slant from above and rested 36 degrees askew. Both came from the scroll turn.
  - **Askew:** the turn was 2376 degrees over the page, which leaves a six-armed asterisk 36 degrees off at the end.
    It is now 2400, a multiple of 60, so every asterisk is upright again at the bottom (`base.css`).
  - **On a slant:** the star slid in on `transform` like the field and the button, and a turn is applied over a
    transform, so its slide was turned with it. On request it now rises straight up out of a slot once the field
    has landed. The slot is a box the star's size with its overflow hidden (`.mail__slot`), so the star appears out
    of nowhere. It rises on `translate`, which is applied after the turn, so its path is never turned: 900 ms,
    `cubic-bezier(0.16, 1, 0.3, 1)`, after 1.3 s.
  - **Checked** with the `track` scenario: the star keeps its x and rises 26 px into place between 12.2 and 12.8 s of
    the auto-play, resting at 2400 degrees. Photographed at 12.4 s, only its top arms show above the slot's edge.

After the pass:

- `pnpm build` passes (script 384 kB, styles 51 kB).
- No console errors at 1857 by 922, 390 by 844 or with reduced motion, nor in the full auto-play.
- No sideways scroll.
- The fan and the frames still have a clear top edge, and the hand-over still matches (mask within 0.0003).

## A flicker as the front card lands, 2026-12-06

She saw a glitch on the first card as the cards land.

- **Where:** stepped frame by frame on a virtual clock, the page changed smoothly except for a burst of four frames at
  1.08 to 1.13 s, where the change per frame nearly doubled (about 7.7 against 4). The film's own frames placed it:
  frame 28 rendered the front card about 20% too dark, with a dark diagonal band. Its neighbours matched each
  other, and older renders had the same fault on the same frame.
- **Why:** not the animation. The front card's transform, the focus and the f-stop are identical across frames 27 to
  29. Rendered small with Cycles' persistent data on, frame 28 came out at 94 against 118 round it; with it off, 118
  like the rest.
- **Fix:** `bake/cards.py` renders the arrival without persistent data, and all 32 frames were rendered again.
- **Checked:** the film's change per frame now falls smoothly to zero. On the page, frames 65 to 68 change by 4.1 to 3.8,
  in line with their neighbours, and the front card stays bright through the landing.

## Every screen size, 2026-12-07

She asked for the page and its pictures to work on phones, tablets, laptops and 4K screens.

Before, measured on 15 classes of screen (`scratchpad/resp/audit.mjs`: every scene photographed, the unit, text sizes, and how far each picture is enlarged):

- **Phones in a browser.** The browser's bars leave about 390 by 664 of a 390 by 844 screen, so the old fit shrank the whole drawing to 65 to 94% and left empty strips beside it: 61 px a side on an iPhone SE, 42 on an iPhone. The tile grid showed page-coloured bars at its sides. The feature labels and the badge were 9 to 9.5 px. On the SE the typed address ran out of its field.
- **A phone on its side.** The wide sheet was drawn at a third of its size, with the logo at 8 px.
- **An upright iPad.** The phone drawing was centred in a 511 px column, with 154 px empty each side.
- **Square windows.** The wide sheet sat in a band with 177 px empty above and below. The wall and waitlist pictures stopped short of the screen's edges, leaving black bars.
- **Sharpness.** The two scene pictures were enlarged 1.7 times on a MacBook and 2 times on 4K and on phones, so the phone screens in the waitlist picture were soft.

What changed:

- **Three cases from two drawings** (Layout, above). Upright and square screens get the upright drawing, which fills the width and takes the screen's height, so there are no strips. Tablets and square windows are the same drawing wider, between 390 and 640 units. The wide sheet is kept for wider screens, its pictures now always cover, and what stands on them moves with them. Each upright scene holds its parts to the screen's top and foot:
  - **Hero:** the words keep their distance to the foot, and the fan narrows on a short screen.
  - **Wall:** the phone keeps standing on the step and narrows when the words would be in its way.
  - **Tiles:** the grid spans the width, and its height is shared out (the phone tile gives way first).
  - **Waitlist:** the picture lifts on a short screen so the mark stays clear of the words, and the giant word's slide ends on the screen's right edge at any width.
  - **Sign-up:** the form keeps its distance to the foot, and the hanging cards rise on a short screen.
- **Floors.** No text under 12 px anywhere. On the narrowest phones the feature row closes up to keep its 12 px words on screen. The bar and the words keep clear of a notch, and the bar's button is at least 40 px tall on a touch screen.
- **Pictures.** The wall and waitlist scenes were rendered again at 4800 px, twice their old size, in 62 s and 74 s. Scaled down, they match the old renders (average difference 0.19 and 0.26 of 255, no pixel off by more than 20). Every large picture is now a set of widths with `sizes`:
  - **Scene pictures:** 1200 to 4800 px, plus upright crops of 1080, 1620 and 2160.
  - **The fan:** 1400 to 2800 px.
  - **The corner and hanging pairs:** 1000 to 2800 px, re-saved from their 2800 renders, which were shipped at 2000.
  - **What a screen downloads:** the size it draws, about 10 to 210 kB per picture. The card film stays at 720 px. Its frames are out of focus by design: photographed at 4K 0.9 s in, enlarged 3.9 times, they read as the same soft arrival.
- **Mistakes caught while checking.**
  - The upright sheet's size was overridden by the wide rule, which came later in `story.css`. On an iPad, the wall phone sat a third of the way across and the waitlist mark missed the dark phone.
  - The SE's feature row was 16 px too wide.
  - On an ultrawide screen the larger phone touched the words beside it; they now move out with it.
  - The studio, helper and "Planned payments" tiles were shipped at 1000, 1000 and 720 px from larger renders. A tablet draws those tiles much wider (up to 1.95 times enlarged on an iPad Pro), so they are re-saved at their full width: 1876, 1876 and 1100. Scaled down, they match the old files (average difference at most 1.04 of 255).
  - Upright crops of 2160 px cost a 3x phone first-draw time. With its processor slowed 4 times, it dropped 16 frames over four replays (up to 117 ms) against the old site's 4 (up to 67 ms), most of them as the wall rose. Phones now get at most 1620: 7 frames, none over 33 ms.

Measured after, on the production build, 22 classes of screen. They run from a 360 by 690 phone through tablets, laptops and square windows to 3840 by 2020 and a 3440 by 1300 ultrawide:

| Check | Result |
|---|---|
| Text under 12 px | None on any screen (the phone's own screen is a picture and is left out) |
| Feature row overflow | None, at 360 px either |
| Sideways scroll, console errors | None |
| Most enlarged picture, wide screens | 1.03 times at 4K (was 2.02), 0.86 on a MacBook (was 1.72), 0.97 at 2560 by 1300 |
| Most enlarged picture, upright screens | 0.96 on an iPhone SE (was 1.1); 1.69 on an iPhone at 3x (was 1.99) and 1.56 on a Pixel at 2.6x (was 2.07); 1.86 on an iPhone Pro Max (not measured before); 1.1 on an iPad (was 2.2); 1.35 on an iPad Pro |
| Auto-play at 390 by 664, 3x, processor slowed 4 times | First visit 814 and 815 frames of about 870 (old site 805 and 810), then 868 or 869 in each replay with 1 or 2 frames of 33 ms (old site 0 to 2, up to 67 ms) |
| Auto-play at 1920 by 960 | 807 frames on a first visit (old site 813 and 821), then 870 and 870 with none long, as the old site |
| Reduced motion | The still column at phone, iPad and 1080p sizes: no errors, no sideways scroll, no text under 12 px |
| `pnpm build` | Passes. Script 384 kB (135 kB gzipped), styles 54 kB (14 kB gzipped) |

## Credits

- The clay look: inspired by four photographs of Coop Pank's bank cards on Pinterest (pins listed in the sixth pass); the shapes and arrangements on this page are our own, without their marks. The chip's pattern, size and colour, and the place of the network's mark, were measured on the cards in one of them (pin 383720830768055360).
- The buttons' hover: Cuberto's call-to-action button (cuberto.com), its motion and timings read from the site's stylesheet and rebuilt in `src/ui/roll.css`.
- Mastercard's symbol on the cards is Mastercard's trademark.
- The reference: "swapie", a 15-second motion concept for a wallet site by Arestov Design (Leonid Arestov, UI/UX and motion designer), found on Pinterest (pin 358106607886258436), where the pin names him.
- Portraits in the phone's row of people: five photographs released under CC0, from StockSnap by way of Openverse. "Person Smiling", "Smiling Man", "Smiling Woman" and "Female Portrait" by Matt Moloney; "Black Portrait" by Kristin Hardwick.
- Motion: the long settle follows the `animation-principles` skill's guidance on easing into rest (iart-ai/motion-design-skills).

## Not done, and known gaps

- Not tested on a real phone. The phone check is a desktop processor slowed down; the graphics chip was not slowed.
- A phone on its side still draws the tile grid as a centred strip (476 px wide on an 844 px screen): the grid is wider than it is tall, so on so short a screen it cannot fill the width. Everything is readable and nothing is cut.
- The 12 px floors also apply in the recording panel (`?frame`). Where its panel is small, the badge is drawn larger than in the reference, about 12 px against 8 at a 1080 square.
- At phone size with the processor slowed 4 times, the scroll scenes drop frames (about 800 of 870 in the auto-play). Not investigated yet.
- The first load in a freshly started browser stutters in its first second and once when the wall first appears (see the table). A reload plays every frame.
- The settled fan moves as one piece; in the reference each card settles on its own.
- The glass pictures of the earlier passes (`src/assets/art/`, made by `bake/art.py` and `bake/plates.py`) are no longer imported anywhere; they stay until the clay look is approved, then go.
- The phone screen's brand mark under "Quick transfers" (`MergeArt`) keeps the reference's colours; it is the app's mark, not a card texture, so the clay pass left it.
- In the reference's waitlist scene the cube grid also shows past the dark phone's top end (the top right of the picture, frames 9.7 to 9.9 s); ours shows black there. What stands there in the reference's scene is not clear at its size.
- The tile grid, the giant word and the sign-up stand on `#F0F1F5` in the reference (the hero is lighter, `#F3F3FD` to `#F8F6FD`); here every scene is on `#F8F9FD`.
- The reference's hero has a large, faint outlined letter behind the fan on the right; this page has none.
- The top card's name sits about 20 parts of 1000 to the right of the reference's.
- The sign-up form has nowhere to send an address. It only checks it.
- No clip has been recorded; `/?frame` is there for that.

## Before this is published

- Credit the reference where the page is posted, with the designer's name once it is known.
- The cards carry Mastercard's symbol, a trademark, on a made-up product. Decide before posting whether to keep it; `MastercardMark` in `src/ui/marks.tsx` is the one place to change.
- Decide whether the wording should stay ours or follow the reference; it is all in `src/content.ts`.
