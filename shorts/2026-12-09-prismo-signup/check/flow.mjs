// Walks the app like a visitor: the sign-up form's errors, the Google note, log-in and back, the
// carousel; then a valid sign-up into the dashboard (name, handle, avatar, welcome note, focus), the
// watchlists, the watch toggles, a new watchlist, Explore F&O (tiles, index cards, the positions
// table's filters and watch toggles, the contract lists), the Masterclass card, a screen still in
// design, the pages built after F&O (Mutual Funds, the three Investments pages, Watchlist, a stock page,
// Markets, the option chain and Tools), and finally the log-in path. Prints what the page shows and where focus is at each step.
// usage: node check/flow.mjs <url>
import { load, openChrome, sleep } from './cdp.mjs'

const [url] = process.argv.slice(2)
const page = await openChrome()
const results = []
const expect = (label, actual, wanted) => {
  const ok = JSON.stringify(actual) === JSON.stringify(wanted)
  results.push(ok)
  console.log(`${ok ? 'pass' : 'FAIL'}  ${label}: ${JSON.stringify(actual)}${ok ? '' : `  (wanted ${JSON.stringify(wanted)})`}`)
}

const js = (value) => JSON.stringify(value)

async function center(selector) {
  const box = await page.evaluate(`(() => {
    const el = document.querySelector(${js(selector)})
    if (!el) return null
    el.scrollIntoView({ block: 'center', inline: 'center' })
    const r = el.getBoundingClientRect()
    return [r.left + r.width / 2, r.top + r.height / 2]
  })()`)
  if (!box) throw new Error(`no element for ${selector}`)
  return box
}

async function click(selector) {
  const [x, y] = await center(selector)
  for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) {
    await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 })
  }
  await sleep(150)
}

async function type(selector, text) {
  await click(selector)
  await page.evaluate(`document.querySelector(${js(selector)}).select()`)
  await page.send('Input.insertText', { text })
  await sleep(60)
}

async function waitFor(selector) {
  await page.evaluate(`new Promise((resolve, reject) => {
    const started = performance.now()
    const poll = () => document.querySelector(${js(selector)}) ? resolve(true) : performance.now() - started > 6000 ? reject(new Error('timed out waiting for ${selector}')) : setTimeout(poll, 50)
    poll()
  })`)
}

const text = (selector) => page.evaluate(`document.querySelector(${js(selector)})?.textContent ?? null`)
const focused = () => page.evaluate(`document.activeElement?.id || document.activeElement?.className || document.activeElement?.tagName`)
const notes = () => page.evaluate(`[...document.querySelectorAll('.field')].map((f) => (f.dataset.invalid ? '!' : '') + (f.querySelector('.field__note')?.textContent ?? ''))`)
const invalid = () => page.evaluate(`[...document.querySelectorAll('.field__input')].map((i) => i.getAttribute('aria-invalid') === 'true')`)
const slide = () => page.evaluate(`[document.querySelector('.caption__slide[data-state="current"] .caption__title').textContent, [...document.querySelectorAll('.caption__dot')].findIndex((d) => d.getAttribute('aria-current') === 'true')]`)
const lists = () => page.evaluate(`[...document.querySelectorAll('.wl__toggle')].map((b) => [b.querySelector('.wl__name').textContent, b.getAttribute('aria-expanded'), document.getElementById(b.getAttribute('aria-controls')).inert])`)
const pressed = () => page.evaluate(`[...document.querySelectorAll('.watch')].map((b) => [b.getAttribute('aria-label'), b.getAttribute('aria-pressed')])`)
const overflow = () => page.evaluate(`(() => { const de = document.documentElement; return de.scrollWidth === de.clientWidth && de.scrollHeight === de.clientHeight })()`)

try {
  await page.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 960, deviceScaleFactor: 1, mobile: false })
  await load(page, url)
  await waitFor('.caption__dot')

  // ---------------------------------------------------------------- sign-up page
  await click('.btn--primary')
  expect('empty submit: notes', await notes(), ['!Enter your name.', '!Enter your email.', '!Must be at least 8 characters.'])
  expect('empty submit: aria-invalid', await invalid(), [true, true, true])
  expect('empty submit: focus', await focused(), 'signup-name')

  await type('#signup-name', 'Maya Rao')
  expect('fixing the name clears its error', await notes(), ['', '!Enter your email.', '!Must be at least 8 characters.'])
  await type('#signup-email', 'maya@')
  await type('#signup-password', 'short')
  await click('.btn--primary')
  expect('bad email, short password', await notes(), ['', '!Enter a valid email address.', '!Must be at least 8 characters.'])
  expect('focus goes to the email', await focused(), 'signup-email')

  await click('.btn--secondary')
  expect('Google note', await text('.auth__status'), 'Google sign-in is not connected in this demo.')

  await click('.auth__switch .link')
  expect('log-in view', await page.evaluate(`[document.querySelector('.auth__title').textContent, document.title]`), ['Log in', 'Log in · Prismo'])
  expect('focus on the log-in heading', await focused(), 'auth__title')
  await click('.btn--primary')
  expect('empty log-in', await notes(), ['!Enter your email.', '!Enter your password.'])
  await click('.auth__switch .link')
  expect('back to sign up', await page.evaluate(`[document.querySelector('.auth__title').textContent, document.title]`), ['Sign up', 'Sign up · Prismo'])

  expect('carousel starts on the reference slide', await slide(), ['Introducing AutoReports 2.0®', 1])
  await click('.caption__arrow[aria-label="Next slide"]')
  expect('next', await slide(), ['Strategies you can test', 2])
  await click('.caption__dot[aria-label^="Slide 1"]')
  expect('dot 1', await slide(), ['Intraday, minute by minute', 0])
  await click('.caption__arrow[aria-label="Previous slide"]')
  expect('previous wraps to the last', await slide(), ['Goals that keep score', 3])
  expect('hidden slides are inert', await page.evaluate(`[...document.querySelectorAll('.caption__slide')].map((s) => s.inert)`), [true, true, true, false])
  expect('sign-up page: no overflow', await overflow(), true)

  // ---------------------------------------------------------------- Get started opens the dashboard
  await type('#signup-name', 'Maya Rao')
  await type('#signup-email', 'maya@example.com')
  await type('#signup-password', 'longenough1')
  await click('.btn--primary')
  await waitFor('.dash .traded')
  await sleep(250)
  expect('the route and title', await page.evaluate(`[location.hash, document.title]`), ['#/explore/stocks', 'Stocks · Prismo'])
  expect('the member in the top bar', await page.evaluate(`[document.querySelector('.top__name-text').textContent, document.querySelector('.top__handle').textContent, document.querySelector('.avatar').textContent]`), ['Maya Rao', '@maya', 'MR'])
  expect('the member on the card', await page.evaluate(`[document.querySelector('.pcard__name').textContent, document.querySelector('.pcard__handle').textContent]`), ['Maya Rao', '@maya'])
  expect('the welcome note', await text('.welcome__text'), 'Welcome to Prismo, Maya. This is a design demo: no account was made and nothing you typed was sent.')
  expect('focus on the page heading', await page.evaluate(`document.activeElement.tagName + ' ' + document.activeElement.textContent`), 'H1 Explore stocks')
  await click('.welcome__close')
  expect('the welcome note closes', await page.evaluate(`document.querySelector('.welcome') === null`), true)

  // ---------------------------------------------------------------- watchlists
  expect('Software opens first', await lists(), [
    ['Top 10 hot', 'false', true],
    ['Software (3)', 'true', false],
    ['Green energy', 'false', true],
    ['Healthcare trending', 'false', true],
    ['High risk- High return', 'false', true],
    ['Auto Stocks', 'false', true],
  ])
  await click('.wl__list:nth-child(1) .wl__toggle')
  expect('Top 10 hot opens, Software shuts', (await lists()).slice(0, 2), [['Top 10 hot (10)', 'true', false], ['Software', 'false', true]])
  expect('its preview and its link', await page.evaluate(`[...document.querySelectorAll('.wl__list:nth-child(1) .wl__item-name')].map((n) => n.textContent).concat(document.querySelector('.wl__list:nth-child(1) .wl__all').textContent)`), ['Nvidia', 'Tesla Inc', 'Meta', 'View all 10 in Top 10 hot'])
  await click('.wl__list:nth-child(1) .wl__toggle')
  expect('and shuts again', (await lists())[0], ['Top 10 hot', 'false', true])

  // ---------------------------------------------------------------- watch toggles
  expect('watched rows', await pressed(), [['Watch Coca Cola, Inc.', 'true'], ['Watch BMW Corp.', 'true'], ['Watch UPS Inc.', 'false'], ['Watch Amazon.com, Inc.', 'false']])
  await click('.watch[aria-label="Watch UPS Inc."]')
  await click('.watch[aria-label="Watch Coca Cola, Inc."]')
  expect('toggled', (await pressed()).map((p) => p[1]), ['false', 'true', 'true', 'false'])

  // ---------------------------------------------------------------- a new watchlist
  await click('.wl__create')
  expect('the dialog opens', await page.evaluate(`document.querySelector('.newlist').open`), true)
  await click('.newlist__create')
  expect('an empty name is refused', await page.evaluate(`[document.querySelector('.newlist__error')?.textContent, document.activeElement.id.endsWith('-new-name')]`), ['Give the list a name.', true])
  await type('.newlist__input', '  Dividend   picks ')
  await click('.newlist__create')
  expect('the dialog closes', await page.evaluate(`document.querySelector('.newlist').open`), false)
  expect('the new list is open and empty', (await lists()).at(-1), ['Dividend picks (0)', 'true', false])
  expect('its empty note', await text('.wl__list:last-child .wl__empty'), 'No stocks yet. Add one with the plus in Top by Market Cap.')
  expect('focus back on the button', await focused(), 'wl__create')
  await click('.wl__create')
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
  await sleep(150)
  expect('Escape closes the dialog', await page.evaluate(`document.querySelector('.newlist').open`), false)

  // ---------------------------------------------------------------- Explore, F&O
  await click('.side__leaf[href="#/explore/fno"]')
  await waitFor('.fno .pos__table')
  await sleep(200)
  expect('F&O: route, title and focus', await page.evaluate(`[location.hash, document.title, document.activeElement.tagName + ' ' + document.activeElement.textContent]`), ['#/explore/fno', 'F&O · Prismo', 'H1 Explore futures and options'])
  expect('F&O: the sidebar marks it', await page.evaluate(`[...document.querySelectorAll('.side__leaf')].map((a) => [a.textContent, a.getAttribute('aria-current')])`), [['Stocks', null], ['F&O', 'page'], ['Mutual Funds', null]])
  expect('F&O: its Masterclass card', await page.evaluate(`[document.querySelector('.promo__title').textContent, document.querySelector('.promo__explore').getAttribute('href')]`), ['F&O Masterclass', '#/learn/fno-masterclass'])
  expect('F&O: tools', await page.evaluate(`[...document.querySelectorAll('.fno .tool')].map((a) => [a.textContent, a.getAttribute('href')])`), [
    ['Easiest trades', '#/tools/easiest-trades'],
    ['Quant based', '#/tools/quant-based'],
    ['Learning', '#/tools/learning'],
    ['Simulator', '#/tools/simulator'],
    ['Strategies', '#/tools/strategies'],
    ['Backtesting', '#/tools/backtesting'],
  ])
  expect('F&O: every illustration loaded', await page.evaluate(`[...document.querySelectorAll('.fno img')].filter((img) => !(img.complete && img.naturalWidth > 0)).map((img) => img.src)`), [])
  expect('F&O: index cards', await page.evaluate(`[...document.querySelectorAll('.idx__card')].map((c) => [c.querySelector('.idx__name').textContent, c.querySelector('.idx__price').textContent, c.querySelector('.idx__move').textContent, c.querySelector('.idx__expand').getAttribute('aria-label')])`), [
    ['APPLE', '$203.65', '-90.83 (-2.71%)', 'Open the APPLE chart'],
    ['META', '$271.34', '+49.53 (+1.93%)', 'Open the META chart'],
    ['AMAZON', '$310.48', '-60.45 (-1.35%)', 'Open the AMAZON chart'],
  ])
  const positions = () => page.evaluate(`[...document.querySelectorAll('.pos__table tbody tr')].map((tr) => tr.querySelector('th').textContent)`)
  const chips = () => page.evaluate(`[...document.querySelectorAll('.pos__chips button')].map((b) => b.getAttribute('aria-pressed'))`)
  expect('F&O: positions, as the design lists them', (await positions()).slice(0, 6), ['S&P 500', 'Nasdaq-100', 'Dow Jones Industrial', 'Russell 2000', 'Crude Oil (WTI)', 'BANKNIFTY SEP 2600 PE'])
  expect('F&O: ten rows under All', (await positions()).length, 10)
  expect('F&O: the first row', await page.evaluate(`[...document.querySelector('.pos__table tbody tr').querySelectorAll('th, td')].map((c) => c.textContent)`), ['S&P 500', '', 'ES', '$50 x', '$127.34', ''])
  expect('F&O: watched rows', await page.evaluate(`[...document.querySelectorAll('.pos .watch')].slice(0, 5).map((b) => b.getAttribute('aria-pressed'))`), ['true', 'true', 'false', 'false', 'false'])
  await click('.pos__chips button:nth-child(2)')
  expect('F&O: S&P 500 filters the table', [await positions(), await chips(), await text('.chip--select .select__value')], [['S&P 500'], ['false', 'true', 'false', 'false'], 'S&P 500'])

  // The index menu: the dashboard's own list, not the browser's.
  const menu = () => page.evaluate(`(() => {
    const button = document.querySelector('.chip--select .select__button')
    const list = document.getElementById(button.getAttribute('aria-controls'))
    const active = button.getAttribute('aria-activedescendant')
    return [button.getAttribute('aria-expanded'), list.hidden, active ? document.getElementById(active).textContent : null]
  })()`)
  await click('.chip--select .select__button')
  expect('F&O: the index menu opens on the chosen index', await menu(), ['true', false, 'S&P 500'])
  expect('F&O: the menu wears the theme', await page.evaluate(`(() => {
    const list = getComputedStyle(document.querySelector('.select__list'))
    const option = getComputedStyle(document.querySelector('.select__option'))
    return [list.backgroundColor, list.borderTopLeftRadius, option.borderTopLeftRadius, option.fontFamily.startsWith('"DM Sans Variable"'), option.fontSize, option.fontWeight]
  })()`), ['rgb(31, 30, 36)', '12px', '8px', true, '12px', '500'])
  await click('.select__option:nth-child(5)')
  expect('F&O: clicking Dow Jones picks it and closes the menu', [await positions(), await chips(), await menu(), await focused()], [['Dow Jones Industrial'], ['false', 'false', 'false', 'false'], ['false', true, null], 'chip select__button'])
  for (const key of ['ArrowDown', 'Home', 'ArrowDown']) {
    const code = { ArrowDown: 40, Home: 36 }[key]
    await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code: key, windowsVirtualKeyCode: code })
    await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key, windowsVirtualKeyCode: code })
  }
  await sleep(100)
  expect('F&O: arrow keys open the menu and move through it', await menu(), ['true', false, 'S&P 500'])
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
  await sleep(100)
  expect('F&O: Escape closes it and keeps Dow Jones', [await menu(), await text('.chip--select .select__value'), await focused()], [['false', true, null], 'Dow Jones', 'chip select__button'])
  await click('.chip--select .select__button')
  await click('.pos .sec__title')
  expect('F&O: a click elsewhere closes it', (await menu()).slice(0, 2), ['false', true])
  await click('.watch[aria-label="Watch Dow Jones Industrial"]')
  expect('F&O: and watches it', await page.evaluate(`document.querySelector('.watch[aria-label="Watch Dow Jones Industrial"]').getAttribute('aria-pressed')`), 'true')
  await click('.pos__chips button:nth-child(1)')
  expect('F&O: All shows every row again', [(await positions()).length, await chips()], [10, ['true', 'false', 'false', 'false']])
  await click('.pos__tools button')
  await sleep(200)
  expect('F&O: copying the link reports what happened', await page.evaluate(`/^(Link to this page copied\\.|The link could not be copied: .+\\.)$/.test(document.querySelector('.pos [role="status"]').textContent)`), true)

  const contractLists = () => page.evaluate(`[...document.querySelectorAll('.cl__toggle')].map((b) => [b.querySelector('.cl__title').textContent, b.getAttribute('aria-expanded'), document.getElementById(b.getAttribute('aria-controls')).hidden])`)
  expect('F&O: Bank Nifty opens first', await contractLists(), [
    ['Best of Banking', 'false', true],
    ['Bank Nifty (4)', 'true', false],
    ['High risk- High return', 'false', true],
    ['Auto Stocks', 'false', true],
    ['Auto Stocks', 'false', true],
  ])
  expect('F&O: its contracts', await page.evaluate(`[...document.querySelectorAll('.cl__item')].map((i) => [i.querySelector('.cl__meta').textContent, i.querySelector('.cl__price').textContent, i.querySelector('.cl__move').className.includes('up')])`), [
    ['SEP 23 • Nasdaq', '₹64,304', true],
    ['OCT 23 • Nasdaq', '₹64,304', false],
    ['NOV 23 • Nasdaq', '₹610.34', true],
    ['DEC 23 • Nasdaq', '₹64,304', true],
  ])
  await page.evaluate(`document.querySelector('.cl__act[aria-label="Buy 453488 CE, NOV 23"]').focus({ preventScroll: true })`)
  await sleep(250)
  expect('F&O: keyboard focus shows the row actions',await page.evaluate(`[getComputedStyle(document.querySelector('.cl__item:nth-child(3) .cl__actions')).opacity, getComputedStyle(document.querySelector('.cl__item:nth-child(3) .cl__quote')).opacity]`), ['1', '0'])
  await click('.cl__act[aria-label="Remove 453488 CE, NOV 23 from Bank Nifty"]')
  expect('F&O: removing a contract', await page.evaluate(`[document.querySelectorAll('.cl__item').length, document.querySelector('.cl__list[data-open] .cl__title').textContent, document.querySelector('.cl [role="status"]').textContent, document.activeElement.className]`), [3, 'Bank Nifty (3)', 'Removed 453488 CE, NOV 23 from Bank Nifty.', 'cl__toggle'])
  await click('.cl__list:nth-child(1) .cl__toggle')
  expect('F&O: Best of Banking opens, Bank Nifty shuts', [(await contractLists()).slice(0, 2), await text('.cl__list:nth-child(1) .cl__all')], [[['Best of Banking (10)', 'true', false], ['Bank Nifty', 'false', true]], 'View all 10 in Best of Banking'])
  await click('.cl__create')
  expect('F&O: the new-list dialog opens', await page.evaluate(`document.querySelector('.cl .newlist').open`), true)
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
  await sleep(150)
  expect('F&O: Escape closes it, focus back on the button', [await page.evaluate(`document.querySelector('.cl .newlist').open`), await focused()], [false, 'cl__create'])
  expect('F&O: no document overflow', await overflow(), true)
  await click('.tool[href="#/tools/simulator"]')
  await waitFor('.design__title')
  expect('F&O: a tool opens its page', await page.evaluate(`[location.hash, document.title]`), ['#/tools/simulator', 'Simulator · Prismo'])
  await page.evaluate(`location.hash = '#/explore/stocks'`)
  await waitFor('.dash .traded')
  await sleep(200)

  // ---------------------------------------------------------------- Masterclass, a screen in design
  await click('.promo__dismiss')
  expect('Masterclass dismissed', await page.evaluate(`document.querySelector('.promo') === null`), true)
  await click('.side__item[href="#/markets"]')
  await waitFor('.midx')
  expect('Markets opens its page', await page.evaluate(`[location.hash, document.title, document.activeElement.textContent]`), ['#/markets', 'Markets · Prismo', 'Markets'])
  await page.evaluate(`location.hash = '#/learn/masterclass'`)
  await waitFor('.design__title')
  expect('the Masterclass is in design', await page.evaluate(`[document.title, document.activeElement.textContent]`), ['Trading Masterclass · Prismo', 'Trading Masterclass'])
  await click('.design__back')
  await waitFor('.dash .traded')
  expect('back to Explore', await page.evaluate(`[location.hash, document.title]`), ['#/explore/stocks', 'Stocks · Prismo'])
  await page.evaluate(`location.hash = '#/nowhere'`)
  await sleep(300)
  expect('an unknown route goes home', await page.evaluate(`location.hash`), '#/explore/stocks')
  expect('dashboard: no document overflow', await overflow(), true)


  // ---------------------------------------------------------------- the designed pages added after F&O
  const key = async (k, code) => {
    await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code: k, windowsVirtualKeyCode: code })
    await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: k, windowsVirtualKeyCode: code })
    await sleep(80)
  }
  const go = async (hash, ready) => {
    await page.evaluate(`location.hash = '${hash}'`)
    await waitFor(ready)
    await sleep(250)
  }
  const imagesLoaded = () => page.evaluate(`[...document.querySelectorAll('.dash__main img')].filter((img) => !(img.complete && img.naturalWidth > 0)).map((img) => img.src)`)
  const heading = () => page.evaluate(`[document.title, document.activeElement.tagName, document.activeElement.textContent]`)

  await go('#/explore/mutual-funds', '.pfund')
  expect('Mutual Funds: title and focus', await heading(), ['Mutual Funds · Prismo', 'H1', 'Explore mutual funds'])
  expect('Mutual Funds: the sidebar marks it', await page.evaluate(`document.querySelector('.side__leaf[aria-current="page"]').textContent`), 'Mutual Funds')
  expect('Mutual Funds: funds, collections, house funds, quick links, watched funds', await page.evaluate(`['.pfund', '.sec--collections .tool', '.hfund', '.quick__link', '.ftable tbody tr'].map((s) => document.querySelectorAll(s).length)`), [3, 6, 3, 4, 8])
  expect('Mutual Funds: every picture loaded', await imagesLoaded(), [])
  expect('Mutual Funds: no document overflow', await overflow(), true)

  await go('#/investments/stocks', '.perf')
  expect('Investments: title, focus and the open section', [await heading(), await page.evaluate(`[...document.querySelectorAll('.side__leaf')].map((a) => [a.textContent, a.getAttribute('aria-current')])`)], [
    ['Investments · Prismo', 'H1', 'Your stock investments'],
    [['Stocks', 'page'], ['F&O', null], ['Mutual Funds', null]],
  ])
  const candles = () => page.evaluate(`document.querySelectorAll('.perf__candle').length`)
  expect('Investments: the chart draws every traced candle', await candles(), 43)
  await click('.perf__range:nth-child(2)')
  expect('Investments: 1M shows the last 8 candles', await candles(), 8)
  await click('.perf__range:nth-child(1)')
  expect('Investments: 1D says the demo has no data and download is off', [await text('.perf__empty'), await page.evaluate(`document.querySelector('.perf__icon[aria-label^="Download"]').disabled`)], ['No 1D data in this demo. Pick 1M, 3M or 6M.', true])
  await click('.perf__range:nth-child(4)')
  const tickers = () => page.evaluate(`[...document.querySelectorAll('.itable tbody th')].map((t) => t.textContent)`)
  await click('.itable__sort')
  expect('Investments: Company sorts A to Z', await tickers(), ['AMD', 'SKYLINE', 'TSLA'])
  await type('.order input[name="quantity"]', '0')
  await click('.order__submit')
  expect('Investments: a zero quantity is refused and focused', await page.evaluate(`[document.querySelector('.order .order__error')?.textContent, document.activeElement.name]`), ['Enter a quantity above zero.', 'quantity'])
  await type('.order input[name="quantity"]', '5')
  await click('.order__submit')
  expect('Investments: a valid order says nothing was sent', await text('.order .order__status'), 'Demo only, nothing was sent: buy 5 AMD on BSE, delivery, limit $260, GTC.')
  await page.evaluate(`document.querySelector('.order__tab').focus()`)
  await key('ArrowRight', 39)
  expect('Investments: arrow keys switch to Sell', [await page.evaluate(`document.activeElement.textContent`), await text('.order__submit')], ['Sell', 'SELL'])
  expect('Investments: no document overflow', await overflow(), true)

  await go('#/investments/fno', '.ipos__group')
  const groups = () => page.evaluate(`[...document.querySelectorAll('.ipos__group')].map((g) => g.querySelectorAll('tbody tr').length)`)
  expect('F&O Investments: two groups of positions', await groups(), [6, 5])
  expect('F&O Investments: each total is the sum of its rows', await page.evaluate(`[...document.querySelectorAll('.ipos__total span')].map((s) => s.textContent)`), ['84.87', '9.40'])
  await click('.ipos__group tbody tr:nth-child(2) .ipos__check')
  expect('F&O Investments: one unticked row leaves the group half selected', await page.evaluate(`[document.querySelector('.ipos__group thead .ipos__check').indeterminate, document.querySelector('.ipos__group thead .ipos__check').checked]`), [true, false])
  await click('.ipos .chip:nth-child(3)')
  expect('F&O Investments: AAPL shows its group only', await groups(), [5])
  await click('.ipos .chip:nth-child(4)')
  expect('F&O Investments: TSLA has none', await text('.ipos__empty'), 'No TSLA positions.')
  await click('.ipos .chip:nth-child(1)')

  await go('#/investments/mutual-funds', '.mft')
  await click('.mft tbody tr:nth-child(2) .mft__pick')
  expect('Fund Investments: picking a fund opens its SIP', await text('.sip__name'), 'Schwab Market Index Fund')
  await click('.sip__start')
  expect('Fund Investments: a zero SIP is refused', await text('.sip .order__error'), 'Enter an amount above zero.')
  await click('.sip__tab:nth-child(2)')
  expect('Fund Investments: one-time has no monthly date', await page.evaluate(`[document.querySelector('.sip__date') === null, document.querySelector('.sip__start').textContent]`), [true, 'Invest'])
  expect('Fund Investments: every picture loaded', await imagesLoaded(), [])

  await go('#/watchlist', '.itable--watchlist')
  expect('Watchlist: eleven rows as drawn', await page.evaluate(`document.querySelectorAll('.itable--watchlist tbody tr').length`), 11)
  await click('.wlp__tool')
  expect('Watchlist: the toolbar sorts A to Z', (await tickers()).slice(0, 4), ['AAPL', 'AAPL', 'AMD', 'AMSTRO'])
  await click('.wlp__tab:nth-child(2)')
  expect('Watchlist: an empty list says so', await text('.wlp__empty'), 'No stocks in Watchlist 2 yet. Add one with Add new.')

  await go('#/stocks/hdfcbank', '.pchart')
  expect('Stock page: title and the sidebar', [await page.evaluate(`document.title`), await page.evaluate(`document.querySelector('.side__leaf[aria-current="page"]').textContent`)], ['HDFC Bank · Prismo', 'Stocks'])
  await click('.pchart__watch')
  expect('Stock page: Add to watchlist toggles', await page.evaluate(`[document.querySelector('.pchart__watch').getAttribute('aria-pressed'), document.querySelector('.pchart__watch').textContent]`), ['true', 'In watchlist'])
  await click('.pchart__range:nth-child(2)')
  expect('Stock page: 1W says there is no data', await text('.pchart__empty'), 'No 1W data in this demo. Pick 24H.')

  await go('#/markets', '.cal')
  expect('Markets: currencies and the calendar month', [await page.evaluate(`document.querySelectorAll('.fx tbody tr').length`), await text('.cal__title')], [6, 'December 2022'])
  await click('.cal__step:not(.cal__step--back)')
  expect('Markets: the calendar moves to the next month', await text('.cal__title'), 'January 2023')
  expect('Markets: every picture loaded', await imagesLoaded(), [])

  await go('#/investments/fno/option-chain', '.oc__table')
  expect('Option chain: twenty strikes', await page.evaluate(`document.querySelectorAll('.oc__table tbody tr').length`), 20)
  await click('.oc__sort')
  expect('Option chain: STRIKE sorts low to high', await page.evaluate(`[...document.querySelectorAll('.oc__table tbody .oc__strike')].slice(0, 3).map((t) => t.textContent)`), ['10218', '10703', '10778'])

  await go('#/tools', '.shelf')
  expect('Tools: five tools, four coins, three tutorials, five peers', await page.evaluate(`['.shelf__card', '.coins tbody tr', '.tutorial', '.peers tbody tr'].map((s) => document.querySelectorAll(s).length)`), [5, 4, 3, 5])
  await click('.peers__sort')
  expect('Tools: 52 Week sorts low to high', await page.evaluate(`[...document.querySelectorAll('.peers tbody th')].slice(0, 2).map((t) => t.textContent)`), ['JPY to USD', 'CNY to USD'])
  expect('Tools: every picture loaded', await imagesLoaded(), [])
  expect('Tools: no document overflow', await overflow(), true)
  await go('#/explore/stocks', '.dash .traded')

  // ---------------------------------------------------------------- the log-in path
  await page.evaluate(`location.hash = '#/'`)
  await waitFor('.auth__switch .link')
  await click('.auth__switch .link')
  await type('#login-email', 'sam.okafor@example.com')
  await type('#login-password', 'anything')
  await click('.btn--primary')
  await waitFor('.dash .traded')
  await sleep(200)
  expect('log-in names the member from the email', await page.evaluate(`[document.querySelector('.top__name-text').textContent, document.querySelector('.top__handle').textContent, document.querySelector('.avatar').textContent]`), ['Sam Okafor', '@sam.okafor', 'SO'])

  // ---------------------------------------------------------------- the account menu and log-out
  await click('.top__member')
  expect('the account menu opens', await page.evaluate(`[document.querySelector('.top__member').getAttribute('aria-expanded'), document.querySelector('.account__menu').hidden, document.querySelector('.account__who').textContent]`), ['true', false, 'Signed in as sam.okafor@example.com'])
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
  await sleep(100)
  expect('Escape shuts it and returns focus', await page.evaluate(`[document.querySelector('.account__menu').hidden, document.activeElement.className]`), [true, 'top__member'])
  await click('.top__member')
  await click('.account__action')
  await waitFor('.auth__title')
  expect('Log out returns to sign up', await page.evaluate(`[location.hash, document.querySelector('.auth__title').textContent]`), ['#/', 'Sign up'])
  await page.evaluate(`location.hash = '#/explore/stocks'`)
  await waitFor('.dash .traded')
  expect('the demo dashboard shows the sample member again', await text('.top__name-text'), 'Rhea Kapur')

  console.log('problems:', page.problems.length ? page.problems : 'none')
  console.log(`${results.filter(Boolean).length} of ${results.length} checks passed`)
} finally {
  await page.close()
}
