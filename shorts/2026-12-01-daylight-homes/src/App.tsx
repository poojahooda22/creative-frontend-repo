import Hero, { SWITCHES } from './Hero'
import { Closing, Homes, Light, Questions } from './sections'
import { BRAND, FOOTER, HERO, NAV } from './content'

function Mark() {
  // A window with the sun coming through: one square and its slanted patch of light.
  return (
    <svg className="brand__mark" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 3h18v18H3z" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M7 21 13 3h6l-6 18z" />
    </svg>
  )
}

export default function App() {
  // In match mode the page is the model alone, with nothing else to change its size.
  if (SWITCHES.match) return <Hero />
  return (
    <>
      <header className="nav">
        <a className="brand" href="#top">
          <Mark />
          <span>{BRAND}</span>
        </a>
        <nav className="nav__links" aria-label="Primary">
          {NAV.map((entry) => (
            <a key={entry.href} href={entry.href}>
              {entry.label}
            </a>
          ))}
        </nav>
        <a className="button button--line" href="#homes">
          {HERO.book}
        </a>
      </header>
      <main id="top">
        <Hero />
        <Homes />
        <Light />
        <Questions />
        <Closing />
      </main>
      <footer className="footer">
        <a className="brand" href="#top">
          <Mark />
          <span>{BRAND}</span>
        </a>
        <p>{FOOTER.note}</p>
        <p>{FOOTER.credit}</p>
      </footer>
    </>
  )
}
