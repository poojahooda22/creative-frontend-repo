import { useEffect, useRef, useState } from 'react'
import type { ReactElement, RefObject } from 'react'
import { ScenePicture } from './pictures.tsx'
import type { Picture } from './pictures.tsx'

const FRAME_URLS = Object.entries(
  import.meta.glob<string>('../assets/hero/f_*.webp', { eager: true, query: '?url', import: 'default' }),
)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([, url]) => url)

const FPS = 30
/** If the frames are not in by then, the page stops waiting and shows the still. */
const PATIENCE = 1600
/** Frames the film holds on its first picture before it starts to move. */
const HEAD_START = 12

function loadImage(url: string): Promise<HTMLImageElement> {
  const image = new Image()
  image.decoding = 'async'
  image.src = url
  return image.decode().then(() => image)
}

/** A frame decoded once and kept as a bitmap, so drawing it never waits on a decode. */
function loadFrame(url: string): Promise<ImageBitmap> {
  return loadImage(url).then((image) => createImageBitmap(image))
}

interface CardFilmProps {
  /** The settled fan: shown when the film ends, or at once when there is no film. */
  still: Picture
  /** Other pictures that appear during the film; they are decoded before it starts. */
  alongside: readonly RefObject<HTMLImageElement | null>[]
  /** No film: reduced motion. */
  skip: boolean
  /** Called once, when the cards start to arrive (or when the still is shown instead). */
  onStart: () => void
}

/**
 * The fan of cards arriving. 32 frames rendered in Blender, small because the cards are still in
 * motion and out of focus in them (840 by 660, kept 720 wide), drawn on a canvas and blended into
 * each other. When the last frame is reached the sharp still fades in over it; the canvas stays
 * fully drawn underneath until the still is opaque (hero.css), so the page never shows through.
 */
export function CardFilm({ still, alongside, skip, onStart }: CardFilmProps): ReactElement {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stillRef = useRef<HTMLImageElement>(null)
  const [settled, setSettled] = useState(skip)
  const started = useRef(false)

  useEffect(() => {
    const begin = () => {
      if (started.current) return false
      started.current = true
      onStart()
      return true
    }
    if (skip) {
      begin()
      setSettled(true)
      return
    }
    let cancelled = false
    let raf = 0
    const giveUp = window.setTimeout(() => {
      // Too slow a connection for the film to be worth waiting for.
      if (begin()) setSettled(true)
    }, PATIENCE)

    let held: ImageBitmap[] = []
    const release = () => {
      for (const frame of held) frame.close()
      held = []
    }
    // The stills are decoded with the frames: painting a large picture for the first time in the
    // middle of the film would cost a long frame. The elements themselves are decoded, so the size
    // each has chosen from its srcset is the one made ready.
    const stills = [stillRef.current, ...alongside.map((ref) => ref.current)].filter(
      (picture): picture is HTMLImageElement => picture !== null,
    )
    Promise.all([Promise.all(FRAME_URLS.map(loadFrame)), ...stills.map((picture) => picture.decode())])
      .then(([frames]) => {
        held = frames
        window.clearTimeout(giveUp)
        if (cancelled || started.current) {
          release()
          return
        }
        const canvas = canvasRef.current
        const context = canvas?.getContext('2d')
        if (!canvas || !context) {
          release()
          setSettled(true)
          return
        }
        // The canvas takes the frames' own size; the stylesheet stretches it over the still's box,
        // which has the frames' shape.
        canvas.width = frames[0].width
        canvas.height = frames[0].height
        // The first frame is drawn before the clock starts, and the film waits a few frames after
        // that. The first time the browser draws a canvas or a large picture it has setting up to
        // do; done here, on a picture that is not moving yet, it does not show as a stutter.
        context.drawImage(frames[0], 0, 0)
        let waited = 0
        const last = frames.length - 1
        // The film's clock starts at its first frame. (Starting it at the time of this call would
        // be wrong: a frame's timestamp is when the frame began, which can be earlier, and a
        // negative position would ask for a frame that does not exist.)
        let startedAt = -1
        const draw = (now: number) => {
          if (waited < HEAD_START) {
            waited += 1
            raf = requestAnimationFrame(draw)
            return
          }
          if (startedAt < 0) {
            // The cards start to move now, and the hero's words start with them.
            if (!begin()) {
              release()
              return
            }
            startedAt = now
          }
          const position = Math.min(Math.max(((now - startedAt) / 1000) * FPS, 0), last)
          const index = Math.floor(position)
          const blend = position - index
          context.clearRect(0, 0, canvas.width, canvas.height)
          context.globalAlpha = 1
          context.drawImage(frames[index], 0, 0)
          if (blend > 0 && index < last) {
            // Each frame fades into the next, so 30 frames a second still look smooth at 120.
            context.globalAlpha = blend
            context.drawImage(frames[index + 1], 0, 0)
          }
          if (position < last) {
            raf = requestAnimationFrame(draw)
          } else {
            setSettled(true)
            // The canvas keeps its last frame while the still fades in over it.
            release()
          }
        }
        raf = requestAnimationFrame(draw)
      })
      .catch(() => {
        // A frame failed to load or decode: the still is the whole picture, so show that.
        window.clearTimeout(giveUp)
        if (!cancelled && begin()) setSettled(true)
      })

    return () => {
      cancelled = true
      window.clearTimeout(giveUp)
      cancelAnimationFrame(raf)
      release()
    }
  }, [still, alongside, skip, onStart])

  return (
    <>
      <canvas className="film__frames" ref={canvasRef} data-settled={settled} aria-hidden="true" />
      <ScenePicture className="film__still" picture={still} ref={stillRef} data-settled={settled} />
    </>
  )
}
