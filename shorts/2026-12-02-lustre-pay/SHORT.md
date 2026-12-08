# Lustre Pay

- **Date:** 2026-12-02
- **Concept:** A payment flow that shows its state as weather: rain falls while the bank is checking, lands when you are paid, and never lands when it fails
- **Reference:** Our own Token Rain B-Sides short (`shorts/2026-12-02-token-rain-b-sides`), which came from Leo's "token rain" on X (@double_burger_2). The brand is Lustre, invented for `shorts/2026-12-01-lustre-wallet`.
- **Principle:** The rain is the money. Whether it is falling, landing, lifting away or hanging still tells you what your payment is doing before you read a word.
- **Technique:** A mobile screen in real HTML over a three.js scene; the whole flow as a list of timed steps, with every frame worked out from that list and a time; one renderer shared by every phone on the page; motion written as styles each frame, with no CSS transitions on the screens, so a recording can ask for any instant; videos made by photographing the page frame by frame and encoding in the browser with WebCodecs.
- **Skills used:** product-strategist (which surface to build), motion-design, design-taste-frontend, short-craft
- **Credits:** The rain-on-a-mark idea is Leo's. The engine is copied forward from Token Rain B-Sides. Type is Outfit and JetBrains Mono (SIL Open Font License). The brand, the people and the numbers are invented. Built with an AI coding assistant, Claude Code.
- **Live:** not deployed

## The states

| State | What the rain does | What the mark does | What the screen says | What you can do |
|---|---|---|---|---|
| Review | no rain | rests on the floor | Ready to send, with account, fee and arrival | Pay |
| Checking | falls onto the mark | floats a little | Sending, then which bank is being asked | nothing; it takes seconds |
| Paid | the last drops land, two green rings go out | settles with one small hop | Paid, with a reference and time | Done |
| Not sent | rises a little and fades without landing | goes grey | Not sent: the bank did not answer, no money left the account | Try again |
| Offline | hangs still in mid-air and goes grey | dims | You are offline: it will send when you are back | Cancel payment |

After the end states the scene comes to rest: paid within about 1.3 seconds, not sent within about 0.9.

## Three ways to open it

- `/` is the app. Press Pay. The "Demo" picker in the top bar sets what happens next: the bank pays, the bank times out, or you go offline (it comes back by itself and pays).
- `/?film=tour` is one phone playing a 12-second walk-through: pay, time out, try again, paid, done.
- `/?film=sheet` is four phones, one state each, looping every 5 seconds.

On a screen under 600 px wide the app drops the phone frame and fills the page.

## How it is built

- `src/flow/model.ts`: a flow is a list of steps ("at this second, this phase"). `momentAt(steps, t)` returns the phase, how long it has lasted and where the rain clock stands. A tap adds steps; what the bank does two seconds later is a step with a later time, so there are no timers.
- `src/flow/weather.ts`: the mark, the floor and the rain for one phone, drawn from a moment. Rain that a new phase throws away is drawn fading for a third of a second, not cut.
- `src/flow/conductor.ts`: one clock and one WebGL renderer for every phone. Each phone copies its picture out into its own canvas, then gets its blocks faded in and out by direct style writes.
- `src/flow/Phone.tsx`: the screen's markup. All five phases are always in the page, stacked in one place; only the current one is reachable (`inert` on the rest) and a status line announces each change.
- `src/engine/`: the camera, the extruded mark and the instance pools, copied forward from Token Rain and cut down.

## Recording

```
pnpm dev --port 4331
node check/film.mjs record tour    # captures/lustre-pay-flow.mp4, 1080 x 1620, 12 s
node check/film.mjs record sheet   # captures/lustre-pay-states.mp4, 1600 x 1200, 5 s
node check/film.mjs verify         # plays each file back in Chrome
node check/film.mjs seam tour      # does the loop close?
node check/film.mjs live 390x844@3 # the app: console, overflow, frame times, all three outcomes pressed through
```

`captures/lustre-pay-states.png` is one frame of the sheet, for a still upload.

## Measured on 2026-12-02

- **The flow works:** the check presses through all three outcomes and reads the status line at each stop: Sending, Paid; Not sent, then Paid after Try again; You are offline, then Paid once it returns. The same walk passes with reduced motion on.
- **Files:** both open in Chrome's own decoder at the right size and length (12.000 s and 5.000 s; 3.52 MB and 4.37 MB; H.264 High, 60 frames a second).
- **Loop seams:** tour 0.002 against a mid-loop step of 0.149; sheet 0.145 against 0.112 (mean pixel change, 0 to 255). The seam is no larger than an ordinary step.
- **Screen changes:** the old block is gone (0.12 s) before the new one rises in (0.4 s), so two headings never overlap. Checked on two instants inside the Sending to Paid change.
- **Frame time:** 16.7 ms median while it rains, over four seconds (about 240 frames). At 1400 by 900: one long frame (67 ms) on a first load in a fresh Chrome, none over 25 ms on a reload. At 390 by 844 with the CPU slowed four times, two runs: one or two frames over 25 ms on a first load (worst 67 ms), none or one on a reload (worst 33 ms). This was headless Chrome on a desktop RTX 3060 Ti, not a phone.
- **Main thread:** share of the page's main thread that is busy, from Chrome's own counters (`check/film.mjs cost`). At 1400 by 900: 1.5% at rest, 5.6% while it rains. At 390 by 844 with the CPU slowed four times: 8% at rest, 26 to 35% while it rains (two runs). As first built the page redrew a still picture every frame and sat at 27% at rest; it now paints once when a phase comes to rest and waits.
- **Download:** 222 kB compressed, against 77 kB for the React-only In Check short, so three.js is roughly 145 kB of it (two different apps, so approximate).
- **Layout:** no overflow at either size; console clean.
- **Build:** `pnpm build` passes; the bundle is 798 kB (222 kB gzipped), nearly all three.js and React.

## Known gaps

- Nobody has used it on a real phone, and nobody has watched the videos at speed. It was judged from screenshots and the numbers above.
- The test from the plan, "show the screens with the words hidden to five people and see if four name the state", has not been run.
- One look only: the light Lustre palette. There is no dark mode.
- Inside a real app this would not ship as live three.js (the bundle is too large); the loops would ship as short video, Lottie or Rive. This build is the concept and the web demo.
- `mp4-muxer` prints a deprecation notice on install. It is only used by the recording script.
- Nothing lowers the drop count on a weak device. A quarter to a third of a slowed phone's main thread while it rains leaves little room.
- If the bank takes longer than ten seconds there is no "taking longer than usual" state, only the name of the bank being asked.
- The frame loop still ticks while at rest (it only skips the painting), which is the remaining 8%.

## Research on 2026-12-02

Written up at https://claude.ai/artifact/8uVRQ4iYBUsxfDHpqaBf3G, with a live demo of the same mark and rain on a 2D canvas with no library. What it found: the rain suits a 2 to 9 second wait (Nielsen Norman Group's range for a looping indicator); motion that starts by itself and runs past five seconds beside other content needs a pause control (WCAG 2.2.2); a 2D canvas would cut about 145 kB from the download but costs about the same per frame at 110 drops (0.7 ms on a desktop, 3.8 ms with the CPU slowed four times), so the drop count is what has to fall on weak phones.
