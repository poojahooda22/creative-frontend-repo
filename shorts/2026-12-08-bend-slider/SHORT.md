# Bend Slider

- **Date:** 2026-12-08
- **Concept:** A vertical weight slider whose line bends around the knob, with a held state while dragging and a resting state
- **Reference:** an 8-second motion concept on Pinterest, https://in.pinterest.com/pin/635711303692359485/ (pin title "Motion graphism | 3d graphical animation, Graphical motion graphics, Fitness apps design"). It was uploaded by the account 晚睡 with no source link, so the original designer is not known yet.
- **Principle:** the line is not a track the knob slides on; the knob pushes it aside, and everything near the knob (ticks, labels, glow) is pushed with it. Pressing changes the knob's material, not its size alone.
- **Technique:** one SVG drawn once by React and moved every frame by a plain controller (no React renders while dragging); critically damped springs, Apple's momentum projection and rubber band; one ARIA slider over the drawing for pointer, wheel and keys.
- **Skills used:** `short-craft` (to choose), `apple-design` (springs, momentum, rubber band, press feedback), `better-accessibility` (the slider role, keys, focus ring, reduced motion).
- **Credits:** see the end.
- **Live:** not deployed. Local: `pnpm --filter ./shorts/2026-12-08-bend-slider dev`.

## What the reference does, frame by frame

The clip is 720 x 540 and 8 s long. I read it at 10 frames a second throughout and at 30 a second around the
release (4.5 to 5.6 s), the press (6.8 to 8 s) and the start, and measured the pixels. All lengths below are in
the clip's pixels.

The story of the clip: the knob rests on 18, is dragged down to 11 and held there, up to 26 and held, down to 18
and let go (about 4.5 s); it glides into 18 and rests (5.4 to 7.1 s); then it is pressed again (7.2 s).

- **Scale.** Ticks every pound from 0 to 36, 12.19 px apart. Every sixth is a major tick (brighter and 2 px
  longer). Labels at 6, 12, 18, 24 and 30, and "lbs" in place of 0. The tick at 36 has no label.
- **Line.** 2 px, 33 px left of the knob's centre. Below the knob it is the value's colour, paled towards white;
  above the knob it keeps that colour for about 97 px, then turns grey by 177 px.
- **The bend.** Near the knob the line bends left around it, 20.4 px deep in every one of the 80 frames, held,
  resting or moving. Measured in every row of 22 frames (the line found by its pale colour, to a fraction of a
  pixel), its profile is exp(-(d / 32.5) ^ 2.55) at d px above or below the knob's centre, to within 0.2 px: half
  depth 28 px away, under 1 px beyond 50, gone by about 62. It runs into the straight line with no kink. (A first
  pass measured 21 px and 56 px each way and fitted a raised cosine, which meets the straight line with a slight
  kink.) Ticks and labels near the knob are pushed left by the same amount as the line at their height. The label
  nearest the knob also grows by half.
- **Labels fade with distance.** Strength 0.77 level with the knob, 0.37 at 6 pounds away, 0.14 at 12, gone by 19.
  "lbs" stays white.
- **Glow.** Only left of the line, in the value's colour. 0.8 strong beside the bend, fading to nothing within
  about 45 px to the left. Along the line it reaches about 80 px above the knob but only about 50 below: measured
  on a grid round the knob (from the line, every 4 rows, in three states), it falls off about twice as fast below.
  It is the same whether the knob is held or resting.
- **Colour.** Turns with the value: lime at 11, yellow at 18, orange at 26 (read off the number at rest). In the
  clip the colour lags the value by up to a second and drifts after the knob stops; I read that as keyframing
  and did not copy it.
- **Number.** Right of the knob, riding with it; digits 86 px tall, a light grotesque with a flagged 1. Its
  widths match Segoe UI Light (95 against 93 px for "18", 114 against 115 for "26"). It changes in whole pounds
  with no roll.
- **The two states.** Held: the knob is a ring about 76 px across, lit from the top left (its outer slope bright
  above, its inner slope bright below) round a dish, with bright arrows (grey 157). Resting: a flat disc about
  66 px across in the background's own tone, raised by a light shadow at the top left and a dark one at the bottom
  right, with dim arrows (grey 60). After release the knob sinks over about 0.6 s while it is still gliding; a
  press lifts it in about 0.35 s.
- **Rest positions.** At rest the knob's centre sits exactly on a tick.

## How it is built

- `src/slider/geometry.ts`: every measurement above as a named constant, in the clip's pixels (the value's size,
  the knob's scale and the bend scaled with it are my own, below); the SVG's viewBox scales the whole drawing, so
  it is sharp at any size.
- `src/slider/BendSlider.tsx`: draws the parts once (37 ticks, 6 labels, the line, nine glow discs, the knob's two
  looks, the number) and puts a transparent `role="slider"` layer over them.
- `src/slider/controller.ts`: input and the frame loop. Frames run only while something moves, so a resting
  slider costs nothing. Each frame it bends the line (48 segments through the bend), moves the ticks and labels
  that are near the knob, moves the glow discs, crossfades the knob's look and sets the number and colour.
- `src/slider/physics.ts`: a spring stepped at 240 Hz with Apple's two terms (response, damping ratio 1), the
  momentum projection (deceleration rate 0.992) and the rubber band (constant 0.55).

Choices of my own, where the clip has nothing to copy:

- **Input.** Grabbing the knob holds it where it was grabbed. Pressing elsewhere on the scale springs the knob to
  the finger, which then drags it. A flick carries on and stops on a whole pound.
- **Range.** The knob rests from 6 to 30, the first and last numbers on the scale. Past 30 it gives into the
  unlabelled ticks up to 36 and springs back when let go; below 6 it gives into the ticks down to the unit and
  springs back likewise. Both ends have six ticks of line beyond them, so the bend forms in full at 6 as at 30.
- **Wheel and keys.** A mouse wheel moves one pound per notch; a trackpad scroll moves the knob with the fingers
  and settles on a pound when it stops. Arrow keys move one pound, Page Up and Page Down six, Home and End to the
  ends. The knob shows its held look while the wheel or a key moves it.
- **Haptics.** A 5 ms vibration on each pound where the browser has the Vibration API (Android). iPhone browsers
  have none.
- **The ends of the colour ramp** (0 and 36) continue the clip's turn of hue; the clip never shows them.
- **The glow at the ends.** The clip never takes the knob near an end. Cut off only along the line, the glow ran on
  past the line's end with a straight edge whenever the knob came near one. It is now drawn through a mask: cut
  sharply at the line as before, and fading out over the last 14 px of the line at each end, never past it.
- **Sizes.** The value is smaller than in the clip: font size 84 against 116 (digits 62 px tall against 86), still
  centred 3 px above the knob, starting 50 px right of its centre (60 in the clip). The knob is drawn at 0.88 of
  the clip's size (67 px across held, 58 resting) and 4 px nearer the line, so at rest its edge is where the
  straight line runs, as in the clip. The bend and the glow are scaled with it (the bend 18 px deep), so they sit
  round the smaller knob as the clip's sit round its own.
- **Font.** Inter Variable at weight 200 for the number and 250 for the labels, 2% and 4% tighter. Segoe UI Light
  matches the clip almost exactly but is a Windows font, so it would show only on Windows. Of the five fonts
  already installed in this repo, Inter came closest in shape (compared at the same digit height).
- **Accessibility.** Named "Weight", read as "18 pounds". The focus ring round the knob shows for keyboard focus
  only. Whether focus came from the keyboard is read off the page's last input (a key press, not Alt, Ctrl, Cmd or
  Shift, against a pointer press), not off the focus event: when a window or tab is returned to, focus comes back
  to the slider and Chrome reports it as keyboard focus even after a click, which used to show the ring. Under
  reduced motion the knob jumps instead of gliding, the looks change at once and the page does not fade in. The
  drawing itself is hidden from screen readers.

## Measured

On the production build (`vite preview`), headless Chrome on this machine.

| Check | Result |
|---|---|
| Against the clip, same scale (`check/compare.mjs`) | Labels 2 px above their ticks, as in the clip. Glow strength (green channel) on a grid round the knob, measured from each image's own line, against the clip's glow scaled 0.88: 0.037 RMS at 18 resting, 0.045 at 26 held, 0.049 at 11 held (largest single difference 0.20). The first glow, the same above and below, was 0.14 off at 18: too strong below the knob |
| The bend, measured in every row of our screenshots and of the clip's frames | Against the clip's bend scaled by 0.88: within 0.11 to 0.14 px (RMS, at most 0.55 px) with the knob at 6, 11, 18, 26 and 30, and displaced by more than 1 px over the same rows (44 above to 43 below the knob's centre) |
| Every state's value (`check/compare.mjs`) | Held and released at 18, 26, 11, 30 and 6; arrows, Page Up, three wheel notches, pulled past 30 and below 6, flick: all end on the right whole pound |
| The ends (`check/compare.mjs` with `FULL=1`, the whole screen) | Held and resting at 30 and 6: the bend forms in full, with line beyond it. Pulled past either end: no glow beyond the line's end. Before the mask, with the knob at the bottom the glow ran on below the line's end to the screen's edge, over the hint |
| Focus ring (`check/focus.mjs`) | Shows after Tab and after an arrow key, and is kept as it was across leaving the page and coming back. Never after a click: not on coming back, and not after Alt (as in Alt+Tab). Before the fix, coming back after a click showed it (2 of the 8 steps failed) |
| Ten screens, 344 px phone to 4K (`check/screens.mjs`) | No overflow either way, slider and hint in view, smallest text 14.4 px (iPhone held sideways) |
| Frames, emulated iPhone 15 with the processor slowed 4 times, 1.6 s touch drag and release (`check/frames.mjs`) | No long frames. Of about 870 frames over the two passes, one took 33 ms with no script running in it; every other took 16.9 ms or less. Earlier runs had one or two such frames, up to 200 to 300 ms on a fresh browser's first pass: the GPU process's first use of the drawing |
| Reduced motion | Same values; no glide, no fades |
| Console | No errors or warnings |
| Build | Passes. JS 239 kB (75 kB gzipped, mostly React), CSS 4 kB, Inter's Latin file 48 kB |

## Not done

- No real phone: emulated only.
- Screen readers not tried. Keyboard and the ARIA values were checked in Chrome, but whether VoiceOver on an
  iPhone can swipe a custom `role="slider"` up and down is unverified; a native range input under the drawing
  would be the dependable fix if it cannot.
- The number's font is not the clip's (see Font above).
- The focus ring fix is checked by replaying the events Chrome sends on leaving and coming back (headless Chrome
  moves focus between tabs unreliably), not by switching real windows.
- The original designer is not found, so the credit names only the pin.
- The iPhone version (SwiftUI) is next.

## Credits

- The motion concept: the Pinterest pin above, uploaded by 晚睡; designer unknown.
- Springs, momentum projection and rubber band: Apple, "Designing Fluid Interfaces" (WWDC 2018).
- Typeface: Inter, by Rasmus Andersson (SIL Open Font License), through Fontsource.
