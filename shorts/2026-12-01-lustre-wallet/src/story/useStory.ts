import { useCallback, useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import gsap from 'gsap'
import Lenis from 'lenis'
import { buildTimeline } from './timeline.ts'
import { CUES, SCREENS, TOUR, isLive, isShown } from './timing.ts'
import type { SceneName } from './timing.ts'

export interface SceneFlags {
  /** The scene is rendered: it can be seen, or it is waiting below the screen for its curtain. */
  shown: boolean
  /** The scene can be seen. */
  live: boolean
  /** The scene has its cue and runs what it does by itself. */
  on: boolean
}

export type StoryState = Record<SceneName, SceneFlags>

const EVERYTHING: SceneFlags = { shown: true, live: true, on: true }
const ALL_ON: StoryState = { hero: EVERYTHING, wall: EVERYTHING, bento: EVERYTHING, waitlist: EVERYTHING, mail: EVERYTHING }

function flagsAt(s: number): StoryState {
  const flags = (scene: SceneName, on: boolean): SceneFlags => ({ shown: isShown(scene, s), live: isLive(scene, s), on })
  return {
    hero: flags('hero', true),
    wall: flags('wall', s >= CUES.wall),
    bento: flags('bento', s >= CUES.bento),
    waitlist: flags('waitlist', s >= CUES.waitlist),
    mail: flags('mail', s >= CUES.mail),
  }
}

function sameFlags(a: StoryState, b: StoryState): boolean {
  return (Object.keys(a) as SceneName[]).every(
    (name) => a[name].shown === b[name].shown && a[name].live === b[name].live && a[name].on === b[name].on,
  )
}

function prefersStill(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export interface Story {
  state: StoryState
  /** True when the visitor asked for reduced motion: the scenes are laid out as a plain column. */
  isStatic: boolean
  /** Starts the auto-play. Does nothing unless the story was made with `tour`. */
  startTour: () => void
  /** Scrolls to the end of the story, where the sign-up form is. */
  goToEnd: () => void
}

/**
 * Drives the pinned story. The page is one tall block; how far it has been scrolled is turned into
 * a position `s` in screens, which sets the time of one paused timeline (the curtains) and decides
 * which scenes are visible and which have had their cue.
 */
export function useStory(rootRef: RefObject<HTMLElement | null>, tour: boolean): Story {
  const [isStatic, setIsStatic] = useState(prefersStill)
  const [state, setState] = useState<StoryState>(() => (prefersStill() ? ALL_ON : flagsAt(0)))
  const tourRef = useRef<gsap.core.Timeline | null>(null)
  const lenisRef = useRef<Lenis | null>(null)

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => setIsStatic(query.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    if (isStatic) {
      setState(ALL_ON)
      return
    }
    // The timeline is built inside a context scoped to the story, so its selectors only find the
    // story's own scenes and one revert() puts every style back.
    const built: { timeline?: gsap.core.Timeline } = {}
    const context = gsap.context(() => {
      built.timeline = buildTimeline()
    }, root)
    const range = () => root.offsetHeight - window.innerHeight
    // Without lag smoothing GSAP keeps true time after a slow frame instead of stretching it, so
    // nothing it drives falls behind the scroll position.
    gsap.ticker.lagSmoothing(0)
    let lenisTick: ((time: number) => void) | null = null
    const update = () => {
      const span = range()
      // With smooth scrolling on, Lenis holds the true position; the window's own figure is only
      // read when Lenis is off (the auto-play).
      const y = lenisRef.current ? lenisRef.current.scroll : window.scrollY
      const s = span > 0 ? Math.min(Math.max(y / span, 0), 1) * SCREENS : 0
      built.timeline?.time(s)
      const next = flagsAt(s)
      setState((previous) => (sameFlags(previous, next) ? previous : next))
    }
    if (tour) {
      // The auto-play sets the scroll position itself, so the page must not smooth it or restore it.
      window.history.scrollRestoration = 'manual'
      window.scrollTo(0, 0)
      const proxy = { s: 0 }
      const run = gsap.timeline({
        paused: true,
        onUpdate: () => window.scrollTo(0, (proxy.s / SCREENS) * range()),
      })
      for (const step of TOUR) run.to(proxy, { s: step.s, duration: step.to - step.at, ease: step.ease }, step.at)
      tourRef.current = run
      window.addEventListener('scroll', update, { passive: true })
    } else {
      // One clock for everything: GSAP's ticker advances Lenis, and Lenis tells the story where
      // the page is in the same frame. Two separate frame loops would drift against each other.
      const lenis = new Lenis({ lerp: 0.085, autoRaf: false })
      lenisRef.current = lenis
      lenisTick = (time: number) => lenis.raf(time * 1000)
      gsap.ticker.add(lenisTick)
      lenis.on('scroll', update)
    }
    window.addEventListener('resize', update)
    update()
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      if (lenisTick) gsap.ticker.remove(lenisTick)
      lenisRef.current?.destroy()
      lenisRef.current = null
      tourRef.current?.kill()
      tourRef.current = null
      if (tour) window.history.scrollRestoration = 'auto'
      context.revert()
    }
  }, [rootRef, isStatic, tour])

  const startTour = useCallback(() => {
    tourRef.current?.play(0)
  }, [])

  const goToEnd = useCallback(() => {
    const root = rootRef.current
    if (!root) return
    const end = root.offsetTop + root.offsetHeight - window.innerHeight
    // The button promises the waitlist, so the visit ends with the cursor in the email field.
    const focusField = () => root.querySelector<HTMLInputElement>('.scene--mail input')?.focus({ preventScroll: true })
    if (lenisRef.current) {
      lenisRef.current.scrollTo(end, { duration: 2.4, onComplete: focusField })
    } else {
      window.scrollTo({ top: end, behavior: 'auto' })
      focusField()
    }
  }, [rootRef])

  return { state, isStatic, startTour, goToEnd }
}
