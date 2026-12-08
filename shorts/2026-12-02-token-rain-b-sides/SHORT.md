# Token Rain B Sides

- **Date:** 2026-12-02
- **Concept:** Eight more brands caught in the token rain: each logo an isometric slab with its own weather, one joke and one event per five-second loop
- **Reference:** "token rian" by Leo (@double_burger_2), https://x.com/double_burger_2/status/2128113772141457534. Eight 5-second clips, 720 by 1080: Nvidia, Apple, Anthropic, OpenAI, Google, Microsoft, Tesla, GitHub.
- **Principle:** A logo becomes a small stage. The rain that falls on it behaves the way the company does, and once per loop something happens that is the joke.
- **Technique:** three.js with one fixed orthographic camera; logos extruded from SVG path data; drops, ripples and bars as instanced quads refilled on the CPU every frame; a 2D canvas that composes the scene, the interface pieces and the type; every frame a pure function of loop time; H.264 files encoded in the page with WebCodecs.
- **Skills used:** motion-design, short-craft, design-taste-frontend
- **Credits:** The series idea and the card format (counter and colour tag in the header; brand, weather label and one line in the footer) are Leo's. His cards also carry a series name in the middle of the header; ours do not, so the credit to him has to be in the post text. Logo outlines for Netflix, Stripe, Spotify, Cloudflare, Meta and X come from Simple Icons 16.39, which took each one from the brand's own logo page (Netflix is its outline split into the three strokes). The Simple Icons set is CC0, but its disclaimer says that does not make every icon CC0, none of these six has a license entry of its own, and it asks users to get the brands' permission. The Figma mark is rebuilt from five shapes so each part keeps its colour; Slack is not in Simple Icons, so its mark is written from Slack's published logo. Type is Geist and Geist Mono (SIL Open Font License). Every logo is a trademark of its owner; these cards are parody.
- **Live:** [token-rain-b-sides.vercel.app](https://token-rain-b-sides.vercel.app)

## The eight cards

| # | Brand | The rain's rule | The event | The line |
|---|---|---|---|---|
| 01 | Netflix | red and cream streaks | everything stops in mid-air for "Are you still watching?" until Continue is pressed | Three episodes of rain. Are you still watching? |
| 02 | Stripe | streaks that lean like Stripe's bands, small amounts where they land | a "Payment succeeded" toast: $1,024.00 in, fee $30.00 | Every drop lands. Minus 2.9% + 30¢. |
| 03 | Spotify | drops land only on beats of 120 BPM, with a ring of level bars | two beats are held back and their rain lands at once on the next | It only rains on the beat. |
| 04 | Cloudflare | rain is grey high up and turns orange as it nears the mark | a "Verify you are human" box appears; drops wait in mid-air at its height and fall together when it passes | Rain must verify it is human before landing. |
| 05 | Figma | plain white dashes | a cursor drags a frame, presses Shift + A, and the rain inside snaps to a grid | Auto layout on. Even the rain is 8px apart. |
| 06 | Meta | rain falls into the two openings of the loop, which are dark wells, and is never seen to land | "New posts": everything runs 2.4 times faster for a moment | The rain never lands. The feed has no bottom. |
| 07 | X | landings leave small crosses, not ripples | a "Readers added context" note | They renamed the rain. Nobody uses the new name. |
| 08 | Slack | a drizzle of pings in four colours, an unread badge that counts | someone types @channel and it pours until the badge reads 99+ | Someone typed @channel. Now it pours. |

Facts on the cards that were checked on 2026-12-02: Stripe's standard US card rate is 2.9% + 30¢ (stripe.com/pricing), and 2.9% of $1,024.00 plus $0.30 is $30.00 to the cent; Twitter became X in late July 2023.

## How it is built

- `src/engine/world.ts`: the renderer and camera (20 degrees round, 44 degrees up), the logo builder, the floor, and three instance pools (streaks, flat marks, boxes). Projection is one affine map measured once, so a card can turn a world point into poster pixels and back.
- `src/engine/poster.ts`: draws one frame of one card. `stage()` is the card without its words (background, the WebGL canvas, the card's own interface pieces, the two rules); the header and footer are five lines drawn one by one, so the film can roll a single line over. Design size is 720 by 1080; the canvas is any multiple of it.
- `src/engine/rain.ts`: drops are placed by where they land on screen, so no ripple falls behind the footer. A drop's fall plus its ripple is often longer than its period, so each drop is drawn for its current cycle and the ones before it (`laps`); without that a ripple vanished the moment its drop restarted.
- `src/engine/util.ts`: `warp()` is a clock that can stop or rush and still loop, used by Netflix and Meta.
- `src/cards/*.ts`: one file per card. `update(t)` places every instance for loop time `t` and uses nothing else, so the page, a still and the export always agree.
- `src/capture.ts` and `check/film.mjs`: `?capture` turns the page into a recorder that a script drives in headless Chrome.

## Recording

```
pnpm dev --port 4330
node check/film.mjs record all     # captures/01-netflix.mp4 ... 08-slack.mp4
node check/film.mjs record reel    # captures/token-rain-b-sides.mp4, all eight back to back
node check/film.mjs verify 3.6     # plays each file back in Chrome and saves a decoded frame
node check/film.mjs sheet all      # contact sheets, for review
node check/film.mjs seam all       # does each loop close?
node check/film.mjs live 390x844@3 # the viewer page: console, overflow, frame times

node check/film.mjs record film          # captures/token-rain-film.mp4, the directed film of all eight
node check/film.mjs film-sheet 0 9.5 0.5 # contact sheet of the film, one frame every half second
node check/film.mjs film-strip 5.3 6.3   # every frame of the film between two times
node check/film.mjs film-steps           # frame-to-frame change over the whole film: where it jumps, where it stands still
node check/film.mjs film-verify 4.1 25.9 # decodes the recorded film in Chrome at those times
```

Each file is 1080 by 1620, 60 frames a second, H.264 High profile, 5.000 s (the reel 40.000 s). The scene is rendered at twice that size and scaled down.

## The film (2026-12-03)

One 30-second film of all eight cards, `captures/token-rain-film.mp4`: 1080 by 1620, 60 frames a second, 28.9 MB. The idea it is built on: the card's frame never cuts, and only what is inside it changes.

- **The story.** The rain is the main character. It opens as plain rain on a bare floor under the line "Tokens are raining on every company now." Then each company does its one thing to it. It ends on the same plain rain: "Same rain. Different weather."
- **The change between companies.** One heavy drop in the next company's colour falls to the centre. Where it lands, a ripple spreads over the floor with the next card inside it, the next logo rises out of the floor, and each line of the header and footer rolls over as the ripple passes it.
- **The ending.** The view pulls back from the last card to a wall of all eight round the plain rain, each one timed so its event happens while the wall is in view, then pushes into the middle.

| Film time | What is on screen | Card loop time shown |
|---|---|---|
| 0.0 to 2.5 | Plain rain, card 00, the opening line | 0.0 to 2.5 |
| 2.5 to 5.5 | Netflix: the rain stops for the prompt, Continue is pressed | 2.0 to 5.0 |
| 5.5 to 8.0 | Stripe: the payment toast | 2.35 to 4.85 |
| 8.0 to 11.0 | Spotify: two beats, two held, the drop at 10.0 | 2.0 to 5.0 |
| 11.0 to 13.5 | Cloudflare: the check, then the held rain falls | 2.2 to 4.7 |
| 13.5 to 16.0 | Figma: the frame is dragged and the rain snaps | 1.8 to 4.3 |
| 16.0 to 18.5 | Meta: "New posts", the rush | 2.5 to 5.0 |
| 18.5 to 21.0 | X: the note | 2.4 to 4.9 |
| 21.0 to 24.0 | Slack: @channel, the pour | 2.0 to 5.0 |
| 24.0 to 26.5 | Pull back to the wall of nine | each card shifted so its event falls here |
| 26.5 to 30.0 | Push into the plain rain; the closing line at 27.0 and 27.5 | continues from 0 at the loop |

The drop is the brand's own colour: each card's accent, except X, whose drop is black (its accent is blue, and Figma and Meta before it already arrive in blue). A ripple that would vanish against the card it opens is drawn in that card's ink instead, which is the case for X. The film was recorded again after this change.

Every change of card starts on a half second, which is a beat at 120 beats a minute, the tempo the Spotify card already runs at.

How it is built: `src/reel/reel.ts` holds the timeline and draws any film time from nothing but that time; `src/reel/plain.ts` is card 00, the plain rain. Nothing in the eight cards changed: three stills taken before and after the work are identical byte for byte.

Checked on 2026-12-03:

- The recorded file opens in Chrome at 1080 by 1620 and 30.000 s, and fourteen decoded frames across it show what the table says.
- Frame-to-frame change over all 1,799 steps: the large changes are the ripples between dark and light cards, the pull-back and the push-in, each spread over many frames. The only single frames that jump are Spotify's beats at 8.5, 10.0 and 10.5 s, which are meant to. 44 steps hardly change at all: the Netflix pause.
- Brightness swings between dark and light cards at most once every 2.5 seconds, well under the three flashes a second that the flash guidance warns about. This is read off the timeline above, not measured from the file.
- `pnpm build` passes.

Not done for the film: it has no sound; the one-line joke in each footer is small on a phone, as it is in the loops; and the reference film it was asked to learn from could not be watched, so its direction is mine. The owner watched the recording on 2026-12-03 and asked for one change, X's black drop.

### The film on the page (2026-12-03)

The live page now opens on the film and loops it; "Play all" is the film, the lit button follows whichever company's turn it is, and pressing a card still shows that card's own loop. With reduced motion the page shows one still, the wall of nine.

Two things differ between the page and the recording, both in `src/reel/reel.ts`:

- **The wall.** A recording redraws all nine cards every frame. The page redraws three per frame and shows the other six from pictures a few frames old (`new Reel(film, 3)`), because nine cards a frame did not fit: at phone size with the CPU slowed four times the wall ran at 15 to 30 frames a second. The card the view is leaving or entering is always drawn fresh while it is large.
- **The warm-up.** Before the first frame the page draws each card at the moment its interface piece is up, one ripple, and the wall and the close at a few widths (`Reel.warm()`), so the first use of a shader, a texture or a glyph size is paid for during loading.

Measured on 2026-12-03 in headless Chrome on a desktop RTX 3060 Ti, not on a phone (`FILM=1 node check/film.mjs live <size>`, with `THROTTLE` for the CPU and `BASE` for the address):

- Production build served locally, phone size (720 by 1080 canvas), CPU slowed four times: 1,859 frames over one pass, median 16.7 ms, worst 17 ms, none over 25 ms, in two runs. Before the wall was shared out, the development server at the same settings had 66 frames over 25 ms.
- Same build at desktop size (1080 by 1620 canvas): median 16.7 ms, one to three single frames of 50 to 85 ms in the first pass, at about 5.1, 5.9 and 27.3 s. Over two passes on the development server they never came back in the second. The browser's long-frame report shows no script running in them, so they are graphics-side work done once in a freshly started browser. The warm-up does not remove them.
- The live site after the deploy: same picture, with two such frames in the first pass at phone size too (5.1 and 27.3 s). It serves the same script file as the local build, shows no overflow at either size and a clean console.
- Loading: the warm-up and building the nine cards block the page for about 0.7 s at phone size with the CPU slowed four times, and about 0.2 s at desktop size at full speed.
- A still of the wall taken through the recording path is identical byte for byte before and after these changes, so the recorded film is unaffected.

## Measured on 2026-12-02

- **Loop seams:** the last frame meets the first with the same mean pixel change as two neighbouring frames in mid-loop, on seven cards (for example Netflix 0.546 against 0.545). Spotify reads 2.0 against 0.59 because a beat lands exactly at the seam, the same jump every beat makes.
- **Files:** all nine open in Chrome's own decoder at the right size and length; a decoded frame of each is in `captures/verify`.
- **Viewer frame time:** 16.7 ms median and 16.9 ms worst over four seconds, first load and reload, at 1400 by 900 and at 390 by 844 with the page's CPU slowed four times. This was headless Chrome on a desktop RTX 3060 Ti, not a phone.
- **Viewer layout:** no overflow at either size; console clean.
- **Reduced motion:** with the preference set, the poster draws one frame and does not change over half a second; without it, it does (`REDUCED=1 node check/film.mjs live`).
- **Build:** `pnpm build` passes on the final source. The bundle is 824 kB (233 kB gzipped), nearly all of it three.js and React.

## Changes after the first review (2026-12-02)

- Cloudflare's mark now sits on the floor like the other seven. It used to hang in the air with rain coming out underneath.
- Meta's rain only falls. It used to fall into one opening and rise out of the other; its line changed with it.
- Ripples are no longer cut short when a drop restarts (see `rain.ts` above). This touched every card.
- The series name "TOKEN RAIN · B-SIDES" was taken out of the middle of every card's header.
- Cloudflare's square checkpoint, added in the rework above, was taken out again: only the challenge box marks where the rain waits.
- Every logo now casts a shadow toward the front right, as the reference's do. The shadow used to sit directly under the slab, where the slab hid it. Dark cards also get a faint pool of light on the floor, so the shadow has something to darken.
- Three labels were renamed to what the company is known for, in the reference's way of pairing a company word with a weather word: Netflix from "Binge Front" to "Binge Stream", Cloudflare from "Orange Cloud" to "Human Check" (its tag from "Proxied" to "Turnstile"), and X from "Formerly Rain" to "Formerly Twitter" (its tag from "Since 2023" to "Community Notes").
- The cast shadows were then made much fainter, softer and shorter: the first version was too heavy.
- The footer line, name and caption moved down 54 design pixels, so the margin under the caption equals the margin over the top bar. The scene's centre moved down 27 to keep the logo in the same place within the larger stage, and the area where rain may land grew to match.
- Every logo is now centred between the top line and the bottom line: the middle of the slab sits on the midpoint of the two. It used to sit about 140 design pixels lower. The Netflix prompt and the Figma frame moved up to stay clear of it.
- All nine files were recorded again after the last of these changes.

## Known gaps

- Nobody has watched the clips at speed yet. They were judged from stills, contact sheets, two frame-by-frame strips and the seam numbers.
- Not run on a real phone.
- The slabs are flat-toned. The reference gives some logos a material (glass for Apple, gloss for Tesla); these have three tones and a faint gradient on top.
- Figma's grid looks about a third full (judged by eye on one still, not counted), because each dash keeps its own column and many cells stay empty.
- Of the nine files, only two decoded frames were looked at (Spotify and Cloudflare); for the rest the check is that Chrome opens them at the right size and length.
- The Slack outline was written from the published logo by hand and compared by eye, not against Slack's own file.
- No motion blur.
