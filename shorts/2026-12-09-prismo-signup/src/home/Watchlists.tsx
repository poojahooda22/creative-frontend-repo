import { useId, useRef, useState } from 'react'
import { CaretDown, PlusCircle } from '@phosphor-icons/react'
import { href } from '../router'
import { BrandMark } from './BrandMark'
import { COMPANIES, formatChange, formatPrice, OPEN_WATCHLIST, WATCHLISTS, type Watchlist } from './data'
import { NewListDialog, type NewListDialogHandle } from './NewListDialog'

interface WatchlistsProps {
  /** The lists to show; Explore's by default. */
  initial?: readonly Watchlist[]
  /** The list open at first. */
  initialOpen?: string | null
  className?: string
}

/** All Watchlists: one list open at a time, as in the shot, and a button that makes a new list. */
export function Watchlists({ initial = WATCHLISTS, initialOpen = OPEN_WATCHLIST, className }: WatchlistsProps) {
  const [lists, setLists] = useState<readonly Watchlist[]>(initial)
  const [open, setOpen] = useState<string | null>(initialOpen)
  const dialogRef = useRef<NewListDialogHandle>(null)
  const baseId = useId()

  const create = (name: string) => {
    const id = `${baseId}-${lists.length}`
    setLists([...lists, { id, name, count: 0, preview: [] }])
    setOpen(id)
  }

  return (
    <div className={className ? `wl ${className}` : 'wl'}>
      <ul className="wl__lists">
        {lists.map((list) => {
          const isOpen = open === list.id
          const panelId = `${baseId}-${list.id}-panel`
          return (
            <li key={list.id} className="wl__list" data-open={isOpen ? 'true' : undefined}>
              <h3 className="wl__heading">
                <button className="wl__toggle" type="button" aria-expanded={isOpen} aria-controls={panelId} onClick={() => setOpen(isOpen ? null : list.id)}>
                  <span className="wl__titles">
                    <span className="wl__name">{isOpen ? `${list.name} (${list.count})` : list.name}</span>
                    {isOpen ? null : <span className="wl__count">{list.count === 1 ? '1 item' : `${list.count} items`}</span>}
                  </span>
                  <CaretDown className="wl__caret" size={20} weight="bold" aria-hidden="true" />
                </button>
              </h3>
              <div className="wl__panel" id={panelId} inert={!isOpen}>
                <div className="wl__panel-inner">
                  {list.preview.length === 0 && list.count === 0 ? (
                    <p className="wl__empty">No stocks yet. Add one with the plus in Top by Market Cap.</p>
                  ) : list.preview.length === 0 ? null : (
                    <ul className="wl__items">
                      {list.preview.map((ticker) => {
                        const company = COMPANIES[ticker]
                        return (
                          <li key={ticker} className="wl__item">
                            <BrandMark brand={company.brand} symbol={company.symbol} size={28} />
                            <span className="wl__item-names">
                              <span className="wl__item-name">{company.name}</span>
                              <span className="wl__item-symbol">{company.symbol}</span>
                            </span>
                            <span className="wl__item-quote">
                              <span className="wl__item-price">{formatPrice(company.price)}</span>
                              <span className={`wl__item-change move--${company.change < 0 ? 'down' : 'up'}`}>{formatChange(company.change)}</span>
                            </span>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                  {list.count > list.preview.length ? (
                    <a className="wl__all" href={href('/watchlist')}>
                      View all {list.count}
                      <span className="sr-only"> in {list.name}</span>
                    </a>
                  ) : null}
                </div>
              </div>
            </li>
          )
        })}
      </ul>
      <button className="wl__create" type="button" onClick={() => dialogRef.current?.open()}>
        <PlusCircle size={20} aria-hidden="true" />
        Create new watchlist
      </button>
      <NewListDialog ref={dialogRef} onCreate={create} />
    </div>
  )
}
