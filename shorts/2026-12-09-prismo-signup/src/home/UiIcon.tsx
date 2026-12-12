import type { CSSProperties } from 'react'
import arrowDown from './ui-icons/arrow-down.webp'
import arrowLeft from './ui-icons/arrow-left.webp'
import arrowRight from './ui-icons/arrow-right.webp'
import arrowUpRight from './ui-icons/arrow-up-right.webp'
import arrowUp from './ui-icons/arrow-up.webp'
import calendar from './ui-icons/calendar.webp'
import chevronDown from './ui-icons/chevron-down.webp'
import chevronSelector from './ui-icons/chevron-selector-vertical.webp'
import dotsHorizontal from './ui-icons/dots-horizontal.webp'
import download04 from './ui-icons/download-04.webp'
import flash20 from './ui-icons/flash-20.webp'
import flash from './ui-icons/flash.webp'
import group from './ui-icons/group.webp'
import helpCircle from './ui-icons/help-circle.webp'
import lock01 from './ui-icons/lock-01.webp'
import logOut from './ui-icons/log-out.webp'
import minus from './ui-icons/minus.webp'
import plusSquare from './ui-icons/plus-square.webp'
import plus from './ui-icons/plus.webp'
import wallet03 from './ui-icons/wallet-03.webp'
import x from './ui-icons/x.webp'
import bookmark from './ui-icons/bookmark.webp'
import mic from './ui-icons/mic.webp'
import refresh from './ui-icons/refresh.webp'
import briefcase from './ui-icons/briefcase.webp'
import searchSm from './ui-icons/search-sm.webp'
import calendarSm from './ui-icons/calendar-sm.webp'
import chartSm from './ui-icons/chart-sm.webp'
import info from './ui-icons/info.webp'
import sortStrike from './ui-icons/sort-strike.webp'
import calendarCheck from './ui-icons/calendar-check.webp'
import downloadCircle from './ui-icons/download-circle.webp'
import gauge from './ui-icons/gauge.webp'
import globe from './ui-icons/globe.webp'
import typeArea from './ui-icons/type-area.webp'
import typeBars from './ui-icons/type-bars.webp'
import typeLine from './ui-icons/type-line.webp'
import typePie from './ui-icons/type-pie.webp'
import candles from './ui-icons/candles.webp'
import chevronRight from './ui-icons/chevron-right.webp'
import expand from './ui-icons/expand.webp'
import home from './ui-icons/home.webp'
import lineChart from './ui-icons/line-chart.webp'
import share from './ui-icons/share.webp'
import filter from './ui-icons/filter.webp'
import plusCircle from './ui-icons/plus-circle.webp'
import switchVertical from './ui-icons/switch-vertical.webp'
import calendarDate from './ui-icons/calendar-date.webp'
import cart from './ui-icons/cart.webp'
import currencyDollar from './ui-icons/currency-dollar.webp'
import dotsVertical from './ui-icons/dots-vertical.webp'
import importIcon from './ui-icons/import.webp'
import mySips from './ui-icons/my-sips.webp'
import presentation from './ui-icons/presentation.webp'

// The design's line icons, cut from its 2x render as alpha masks (see page.css .mask-icon), so each keeps
// the drawn shape and takes its colour from the text around it. Each cut includes a 2 px margin around the
// icon's own box, so a 16 px icon is drawn in a 20 px box.
const ICONS = {
  'arrow-down': { src: arrowDown, size: 20 },
  'arrow-left': { src: arrowLeft, size: 20 },
  'arrow-right': { src: arrowRight, size: 20 },
  'arrow-up': { src: arrowUp, size: 20 },
  'arrow-up-right': { src: arrowUpRight, size: 20 },
  calendar: { src: calendar, size: 20 },
  'chevron-down': { src: chevronDown, size: 20 },
  'chevron-selector': { src: chevronSelector, size: 15 },
  dots: { src: dotsHorizontal, size: 20 },
  download: { src: download04, size: 20 },
  flash: { src: flash, size: 20 },
  'flash-20': { src: flash20, size: 24 },
  group: { src: group, size: 24 },
  help: { src: helpCircle, size: 20 },
  lock: { src: lock01, size: 20 },
  'log-out': { src: logOut, size: 24 },
  minus: { src: minus, size: 20 },
  plus: { src: plus, size: 20 },
  'plus-square': { src: plusSquare, size: 24 },
  wallet: { src: wallet03, size: 20 },
  x: { src: x, size: 20 },
  'calendar-date': { src: calendarDate, size: 20 },
  cart: { src: cart, size: 24 },
  dollar: { src: currencyDollar, size: 20 },
  'dots-vertical': { src: dotsVertical, size: 24 },
  import: { src: importIcon, size: 30 },
  'my-sips': { src: mySips, size: 30 },
  presentation: { src: presentation, size: 24 },
  filter: { src: filter, size: 20 },
  'plus-circle': { src: plusCircle, size: 24 },
  sort: { src: switchVertical, size: 20 },
  candles: { src: candles, size: 24 },
  'chevron-right': { src: chevronRight, size: 20 },
  expand: { src: expand, size: 24 },
  home: { src: home, size: 24 },
  'line-chart': { src: lineChart, size: 26 },
  share: { src: share, size: 24 },
  'calendar-check': { src: calendarCheck, size: 22 },
  'download-circle': { src: downloadCircle, size: 21 },
  gauge: { src: gauge, size: 33 },
  globe: { src: globe, size: 21 },
  'type-area': { src: typeArea, size: 22 },
  'type-bars': { src: typeBars, size: 22 },
  'type-line': { src: typeLine, size: 22 },
  'type-pie': { src: typePie, size: 22 },
  briefcase: { src: briefcase, size: 22 },
  'search-sm': { src: searchSm, size: 21 },
  'calendar-sm': { src: calendarSm, size: 22 },
  'chart-sm': { src: chartSm, size: 22 },
  info: { src: info, size: 22 },
  'sort-strike': { src: sortStrike, size: 20 },
  bookmark: { src: bookmark, size: 21 },
  mic: { src: mic, size: 16 },
  refresh: { src: refresh, size: 18 },
} as const

export type UiIconName = keyof typeof ICONS

interface UiIconProps {
  name: UiIconName
  className?: string
  /** Draw larger or smaller than cut, in px (the box, margin included). */
  size?: number
}

/** A design icon, decorative: every control that uses one carries its own label. */
export function UiIcon({ name, className, size }: UiIconProps) {
  const icon = ICONS[name]
  const width = size ?? icon.size
  const height = name === 'chevron-selector' ? 18 : name === 'gauge' ? 22 : width
  const style = { '--icon': `url(${icon.src})`, width, height } as CSSProperties
  return <span className={['mask-icon', className].filter(Boolean).join(' ')} style={style} aria-hidden="true" />
}
