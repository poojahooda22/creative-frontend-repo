import type { ReactElement } from 'react'
import './roll.css'

interface RollLabelProps {
  text: string
}

/**
 * The inside of a pill button that answers a mouse the way Cuberto's call-to-action buttons do: a
 * fill with a domed top rises from below, the label rolls up out of sight and a copy of it rolls in
 * from below in the colour that reads on the fill. The button carries the class `roll` and sets the
 * colours (`--roll-fill`, `--roll-ink`, `--roll-edge`); roll.css has the motion and its source.
 */
export function RollLabel({ text }: RollLabelProps): ReactElement {
  return (
    <>
      <span className="roll__fill" aria-hidden="true">
        <span />
      </span>
      <span className="roll__edge" aria-hidden="true" />
      <span className="roll__label">
        <span data-text={text}>{text}</span>
      </span>
    </>
  )
}
