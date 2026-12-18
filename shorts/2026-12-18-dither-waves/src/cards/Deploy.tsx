// The release card: deploy to production (a), then live in production (b). The project and numbers are mock data.
import { DotText, LiveMark } from '../ui/DotMatrix'

export function DeployA() {
  return (
    <div className="deploy">
      <div className="deploy__head">
        <p className="deploy__title" data-ghost="text">
          Deploy to production
        </p>
        <p className="deploy__meta" data-ghost="text">
          fern-web
        </p>
      </div>
      <p className="time deploy__version">
        <DotText text="3.1.2" data-ghost="art" />
        <span className="time__word" data-ghost="text">
          new release
        </span>
      </p>
      <dl className="panel rows rows--tall">
        <div className="row">
          <dt data-ghost="text">Changes</dt>
          <dd data-ghost="text">18 commits from main</dd>
        </div>
        <div className="row">
          <dt data-ghost="text">Checks</dt>
          <dd data-ghost="text">31 of 31 passed</dd>
        </div>
      </dl>
      <button type="button" className="pill pill--light deploy__action" data-wave-button>
        Deploy 3.1.2
      </button>
    </div>
  )
}

export function DeployB() {
  return (
    <div className="deploy">
      <div className="deploy__head">
        <p className="deploy__title" data-ghost="text">
          <LiveMark />
          Live in production
        </p>
        <p className="deploy__meta" data-ghost="text">
          Took 41 s
        </p>
      </div>
      <p className="time deploy__version">
        <DotText text="3.1.2" data-ghost="art" />
        <span className="time__word" data-ghost="text">
          is live
        </span>
      </p>
      <dl className="panel rows rows--tall">
        <div className="row">
          <dt data-ghost="text">Users on it</dt>
          <dd data-ghost="text">100%</dd>
        </div>
        <div className="row">
          <dt data-ghost="text">Rollback</dt>
          <dd data-ghost="text">3.1.1, one click</dd>
        </div>
      </dl>
      <button type="button" className="pill pill--dark deploy__action" data-wave-button>
        Open site
      </button>
    </div>
  )
}
