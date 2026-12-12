import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { SignOut } from '@phosphor-icons/react'
import { signOut } from '../auth/account'
import { href, navigate } from '../router'
import { initials, mode, type Member } from '../session'
import { BellRinging04, Headphones02, SearchMd, Settings01, Wallet02 } from './figmaIcons'

const UNREAD = 8

/** The member's Google photo when there is one, their initials otherwise or if the photo fails. */
function Avatar({ member }: { member: Member }) {
  const [failed, setFailed] = useState<string | null>(null)
  const photo = member.avatarUrl !== null && failed !== member.avatarUrl ? member.avatarUrl : null
  return (
    <span className="avatar" aria-hidden="true">
      {photo ? (
        <img className="avatar__photo" src={photo} alt="" width="48" height="48" referrerPolicy="no-referrer" onError={() => setFailed(photo)} />
      ) : (
        initials(member.name)
      )}
    </span>
  )
}

/**
 * Who is signed in, as a button that opens a small account menu with Log out. A disclosure rather
 * than an ARIA menu: one action does not need arrow-key navigation, and Tab reaches it next.
 */
function Account({ member }: { member: Member }) {
  const [open, setOpen] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuId = useId()

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      buttonRef.current?.focus()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const onLogOut = async () => {
    if (leaving) return
    setLeaving(true)
    await signOut()
    // Real accounts leave through the app's guard once Supabase reports the sign-out; the demo goes now.
    if (mode === 'demo') navigate('/', { replace: true })
  }

  return (
    <div className="account" ref={rootRef}>
      <button ref={buttonRef} className="top__member" type="button" aria-expanded={open} aria-controls={menuId} onClick={() => setOpen(!open)}>
        <Avatar member={member} />
        <span className="top__who">
          <span className="top__name">
            <span className="top__name-text">{member.name}</span>
            <span className="pro">PRO</span>
          </span>
          <span className="top__handle">@{member.handle}</span>
        </span>
        <span className="sr-only">, account</span>
      </button>
      <div className="account__menu" id={menuId} hidden={!open}>
        <p className="account__who">{member.email ? <>Signed in as {member.email}</> : 'A sample member: sign up to see your own name here.'}</p>
        <button className="account__action" type="button" onClick={onLogOut} aria-disabled={leaving || undefined}>
          <SignOut size={18} aria-hidden="true" />
          {leaving ? 'Logging out…' : 'Log out'}
        </button>
      </div>
    </div>
  )
}

interface TopBarProps {
  member: Member
}

/** The bar above the content: who is signed in, Deposit, then search and the account controls. */
export function TopBar({ member }: TopBarProps) {
  const onSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    navigate('/search')
  }

  return (
    <header className="top">
      <div className="top__start">
        <Account member={member} />
        <span className="top__rule" aria-hidden="true" />
        <a className="deposit" href={href('/deposit')}>
          Deposit
          <Wallet02 />
        </a>
      </div>
      <div className="top__end">
        <form className="search" role="search" onSubmit={onSearch}>
          <SearchMd className="search__icon" />
          <label className="sr-only" htmlFor="top-search">
            Search stocks, sectors and tools
          </label>
          <input className="search__input" id="top-search" type="search" placeholder="Search here..." autoComplete="off" spellCheck={false} />
        </form>
        <a className="iconbtn" href={href('/notifications')} aria-label={`Notifications, ${UNREAD} unread`}>
          <BellRinging04 />
          <span className="iconbtn__badge" aria-hidden="true">
            {UNREAD}
          </span>
        </a>
        <a className="iconbtn iconbtn--settings" href={href('/settings')} aria-label="Settings">
          <Settings01 />
        </a>
        <a className="help" href={href('/help')}>
          <Headphones02 />
          Help
        </a>
      </div>
    </header>
  )
}
