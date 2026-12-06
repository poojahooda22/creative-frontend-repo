import type { ReactElement } from 'react'
import { Faces } from './faces/Faces.tsx'
import { Frame } from './frame/Frame.tsx'
import { Story } from './story/Story.tsx'

/**
 * The page, and the views of it that are tools:
 *   ?tour          the page scrolls itself at the pace of the reference video
 *   ?frame         the auto-play inside a panel on a backdrop, for recording (?frame=scroll: no auto-play)
 *   ?faces         the card faces and app screens laid flat, photographed for the 3D renders
 */
export default function App(): ReactElement {
  const params = new URLSearchParams(window.location.search)
  if (params.has('faces')) return <Faces />
  if (params.has('frame')) return <Frame autoplay={params.get('frame') !== 'scroll'} />
  return <Story tour={params.has('tour')} />
}
