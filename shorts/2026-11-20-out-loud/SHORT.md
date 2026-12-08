# Out Loud

- **Date:** 2026-11-20
- **Concept:** A speaking tutor for system design: you explain out loud, it answers in a voice, fixes your sentences in simple English and asks the next question like an interviewer
- **Reference:** none. This is a practice tool built for its owner, not a deconstruction of another piece.
- **Principle:** the loop is speak, hear the reply, see your own words marked, say it again. Every part of the screen serves one step of that loop.
- **Technique:** a published claude.ai artifact that borrows the viewer's abilities: speech to text (`dictation`), Claude's voice (`tts`), Claude itself (`sample`) and a private per-person document (`db`, `user`). The reply arrives as three tagged parts so the spoken part starts playing before the written marks have finished. A word-level diff draws each fix as a marked-up script line. A raw WebGL2 fragment shader draws the tutor's orb from the phase of the conversation.
- **Skills used:** short-craft, short-new, design-taste-frontend, artifact-design, artifact-capabilities, claude-api (model tiers only), playwright-cli
- **Credits:** none. Typefaces: Lexend and Courier Prime, from Google Fonts.
- **Live:** https://claude.ai/artifact/RvuBVN1wxYVyRaa6JEP5PF (private to its owner until shared)

## What it does

Four kinds of session: explain a concept, mock system design, think aloud on a coding problem, behavioural.
In each one the tutor opens with a line, you press Space (or the mic) and talk, and press it again when you finish.
The tutor then:

1. says one reaction, the single most useful fix, and the next question, in a voice;
2. marks up to four fixes on your own words: the words to drop struck through, the new words highlighted, one plain sentence of why;
3. writes your whole answer the way a strong candidate would say it, which you can hear and then say again;
4. suggests up to two interview phrases, which you can keep.

The notebook counts which kind of mistake keeps coming back (twelve named kinds, each with its rule in plain words) and holds the phrases you kept.

## Run it

```
pnpm install                                   # at the repo root
pnpm --filter ./shorts/2026-11-20-out-loud dev  # the whole loop, against a stand-in for the viewer
pnpm --filter ./shorts/2026-11-20-out-loud test
```

The tutor's voice, ears and brain exist only inside the claude.ai viewer. The dev server loads `dev/fake-claude.js`, a stand-in shaped after the platform's contract (0.2.96), so the loop can be exercised locally. The built page never contains it, and `scripts/build-artifact.mjs` refuses to package a build that does.

## Publish it

```
pnpm --filter ./shorts/2026-11-20-out-loud build
pnpm --filter ./shorts/2026-11-20-out-loud artifact   # writes artifact/out-loud.html
```

Then publish `artifact/out-loud.html` to the same artifact URL with
`capabilities: { sample: {}, dictation: {}, tts: {}, db: {}, user: {} }`.

## Where things are

| File | What it holds |
|---|---|
| `src/content.ts` | The four modes with their prompts and opening lines, and the twelve kinds of mistake |
| `src/tutor.ts` | What Claude is told, and how its three-part reply is read and checked |
| `src/session.ts` | The loop: microphone, call to Claude and voice, each with its own state |
| `src/speech.ts` | What the page measures itself: words, pace, fillers, the word-level marking of a fix |
| `src/notebook.ts` | The notebook and how it is kept in the store |
| `src/host.ts` | The viewer's abilities, as far as this page calls them |
| `src/orb/` | The tutor's orb: one fragment shader on a small canvas |
| `src/ui/` | Start screen, session screen, script of turns, panels |

## What is checked, and what is not

Checked on the packaged page in Chromium, against the stand-in host, with no console errors:

- the full turn (Space, talk, Space, reply spoken, marks drawn, notebook written), a second try, keeping a phrase;
- Enter while the mic is open, a typed answer, a failed call and "Ask again", stopping a reply, ending a session;
- a view with no microphone and no voice (typing only), and a copy opened outside claude.ai;
- one fixed screen at five window sizes from 1360x860 down to 360x640: the document itself never scrolls in either direction, and each inner pane scrolls to its end;
- dark theme, and reduced motion (no animation frames requested);
- the same turn under a strict content security policy: no eval, no network calls.

Not checked:

- **The real viewer.** Dictation, the voice and Claude's replies have only run against the stand-in. Whether Claude's quick tier keeps to the three-part reply format on every turn is not measured. If it does not, the page shows the reply it got and says the notes could not be read.
- **Filler sounds.** The count of "um" and "uh" depends on whether the speech-to-text keeps them, which is not known.
- **A real phone.** The orb holds 60 frames a second at four times CPU slowdown on a desktop graphics card. Its canvas on a phone is 104 px square at pixel ratio 2. It has not been timed on a phone.
- Firefox and Safari. Dictation and the voice are not offered there; the typed path was checked in Chromium only.

## Known limits

- The pace (words a minute) is measured over the time the mic was open, so a long pause before speaking lowers it. It is shown only for answers of at least 15 words and 10 seconds.
- The store has no transactions. Two tabs marking answers in the same second can lose one tab's count.
- Each call sends the last 20 turns. In a longer session the tutor no longer sees the oldest ones.
- The session script is not saved. Closing the page ends it; the notebook stays.
