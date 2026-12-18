// The call pill: people waiting to start (a), then you are in the call (b). People are invented, shown by initials.
interface Person {
  initial: string
  name: string
  tone: string
}

const PEOPLE: readonly Person[] = [
  { initial: 'R', name: 'Riya', tone: 'linear-gradient(140deg, #f4ccab, #dfa27c)' },
  { initial: 'D', name: 'Dev', tone: 'linear-gradient(140deg, #c3cdf2, #91a3de)' },
  { initial: 'S', name: 'Sam', tone: 'linear-gradient(140deg, #cde8cf, #9ccfa3)' },
]
const YOU: Person = { initial: 'K', name: 'You', tone: 'linear-gradient(140deg, #f1c6da, #d99abd)' }

function Avatars({ people }: { people: readonly Person[] }) {
  return (
    <div className="avatars" data-ghost="art">
      {people.map((p) => (
        <span key={p.name} className="avatar" style={{ background: p.tone }} title={p.name}>
          {p.initial}
        </span>
      ))}
    </div>
  )
}

export function CallA() {
  return (
    <div className="call">
      <Avatars people={PEOPLE} />
      <div className="call__text">
        <p className="call__title" data-ghost="text">
          Product sync
        </p>
        <p className="call__sub" data-ghost="text">
          Riya, Dev and Sam waiting
        </p>
      </div>
      <button type="button" className="pill pill--light call__action" data-wave-button>
        Join
      </button>
    </div>
  )
}

export function CallB() {
  return (
    <div className="call">
      <Avatars people={[...PEOPLE, YOU]} />
      <div className="call__text">
        <p className="call__title" data-ghost="text">
          You're in
        </p>
        <p className="call__sub" data-ghost="text">
          4 on the call · 00:08
        </p>
      </div>
      <button type="button" className="pill pill--dark call__action" data-wave-button>
        Leave
      </button>
    </div>
  )
}
