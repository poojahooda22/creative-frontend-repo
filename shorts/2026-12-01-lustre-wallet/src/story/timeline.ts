import gsap from 'gsap'
import { SCREENS, SCROLL } from './timing.ts'
import type { Span } from './timing.ts'

/**
 * The one timeline that scrolling drives. Its time is the scroll position in screens, so a tween
 * placed at 1.6 with a duration of 1 happens between 1.6 and 2.6 screens of scrolling.
 *
 * Every scene change is a curtain: the scene's frame slides up from below while the scene inside
 * it slides down by the same amount. The scene therefore stays still on the screen and only the
 * edge moves, and both moves are plain transforms, which the browser can do without repainting.
 *
 * Call this inside a gsap.context scoped to the story's root: the selectors are the story's own.
 */
export function buildTimeline(): gsap.core.Timeline {
  const timeline = gsap.timeline({ paused: true, defaults: { ease: 'none' } })

  const curtain = (frame: string, body: string, [start, end]: Span) => {
    timeline.fromTo(frame, { yPercent: 100 }, { yPercent: 0, duration: end - start }, start)
    timeline.fromTo(body, { yPercent: -100 }, { yPercent: 0, duration: end - start }, start)
  }

  curtain('.scene--wall', '.scene--wall > .scene__body', SCROLL.wall)
  curtain('.scene--bento', '.scene--bento > .scene__body', SCROLL.bento)

  // The dark backdrop behind the tiles is a plain rising block: nothing inside it has to stay put.
  timeline.fromTo('.bento__under', { yPercent: 100 }, { yPercent: 0, duration: SCROLL.under[1] - SCROLL.under[0] }, SCROLL.under[0])

  curtain('.scene--waitlist', '.scene--waitlist > .scene__body', SCROLL.waitlist)

  // The cut to the giant word. The sheet with the word cut out of it fades in over the picture, so
  // the picture burns out to the page colour everywhere except inside the letters. (Fading is used
  // rather than shrinking the word from a great size: a layer scaled sixty times is not redrawn
  // reliably while it animates.) autoAlpha also keeps the sheet out of the way while it is clear.
  const [zoomStart, zoomEnd] = SCROLL.zoom
  timeline.to(['.wait__sheet', '.wait__nav'], { autoAlpha: 0, duration: (zoomEnd - zoomStart) / 2 }, zoomStart)
  timeline.fromTo(['.word', '.word__nav'], { autoAlpha: 0 }, { autoAlpha: 1, duration: zoomEnd - zoomStart }, zoomStart)

  // The word is at its own size by the time the sheet is solid, then slides left until its last
  // letter is on screen: 26.4% of its box, which is 870 units on the wide sheet. Most of the slide
  // happens early and it eases to a stop, as measured on the reference, so the word is nearly
  // still when the page colour closes over it.
  const [wordStart, wordEnd] = SCROLL.word
  timeline.fromTo('.word__type', { scale: 1.12 }, { scale: 1, duration: zoomEnd - zoomStart, ease: 'power2.out' }, zoomStart)
  timeline.fromTo(
    '.word__slide',
    { xPercent: 0 },
    { xPercent: -26.4, duration: wordEnd - wordStart, ease: 'power2.out' },
    wordStart,
  )

  // The page colour closes over the word; the sign-up scene builds on it.
  const [fadeStart, fadeEnd] = SCROLL.fade
  timeline.fromTo('.mail__ground', { opacity: 0 }, { opacity: 1, duration: fadeEnd - fadeStart }, fadeStart)

  // Keeps the timeline as long as the story, whatever its last tween is.
  timeline.set({}, {}, SCREENS)
  return timeline
}
