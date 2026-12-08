import type { ReactElement, ReactNode } from 'react'
import type { SceneName } from './timing.ts'
import type { SceneFlags } from './useStory.ts'

interface SceneProps {
  name: SceneName
  /** The accessible name of the section. */
  label: string
  flags: SceneFlags
  children: ReactNode
}

/**
 * One scene of the story. The outer element is the curtain's frame and `scene__body` is what the
 * curtain uncovers; the timeline moves the two against each other (see timeline.ts). A scene that
 * is not rendered is not painted, and one that cannot be seen is not reachable with the keyboard.
 */
export function Scene({ name, label, flags, children }: SceneProps): ReactElement {
  return (
    <section
      className={`scene scene--${name}`}
      aria-label={label}
      data-shown={flags.shown}
      data-live={flags.live}
      data-on={flags.on}
      inert={!flags.live}
    >
      <div className="scene__body">{children}</div>
    </section>
  )
}
