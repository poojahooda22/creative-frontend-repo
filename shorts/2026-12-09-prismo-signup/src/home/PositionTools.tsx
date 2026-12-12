import { useState } from 'react'
import { href } from '../router'
import barLineChart from './fno/bar-line-chart-16.svg'
import link03 from './fno/link-03-16.svg'
import searchIcon from './fno/search-md-16.svg'
import shoppingBag from './fno/shopping-bag-02-16.svg'

interface PositionToolsProps {
  /** Where Orders goes from this page. */
  ordersPath: string
}

/** The four icon tools beside a positions heading: search, charts, copy a link to the page, orders. */
export function PositionTools({ ordersPath }: PositionToolsProps) {
  const [note, setNote] = useState('')

  const copyLink = async () => {
    setNote('')
    try {
      await navigator.clipboard.writeText(window.location.href)
      setNote('Link to this page copied.')
    } catch (error: unknown) {
      setNote(`The link could not be copied: ${error instanceof Error ? error.message : 'the browser refused'}.`)
    }
  }

  return (
    <>
      <div className="pos__tools">
        <a className="pos__icon" href={href('/search')} aria-label="Search positions">
          <img src={searchIcon} alt="" width={16} height={16} />
        </a>
        <a className="pos__icon" href={href('/tools/charts')} aria-label="Charts">
          <img src={barLineChart} alt="" width={16} height={16} />
        </a>
        <button className="pos__icon" type="button" aria-label="Copy a link to this page" onClick={copyLink}>
          <img src={link03} alt="" width={16} height={16} />
        </button>
        <a className="pos__icon" href={href(ordersPath)} aria-label="Orders">
          <img src={shoppingBag} alt="" width={16} height={16} />
        </a>
      </div>
      <p className="sr-only" role="status">
        {note}
      </p>
    </>
  )
}
