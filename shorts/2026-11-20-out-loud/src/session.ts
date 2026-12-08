// One practice session: the loop of listen, ask Claude, speak, mark.
// Three things run on their own clocks here: the microphone, the call to Claude and the voice. Each has
// its own state, reported by the platform, and the phase the screen shows is derived from the three.
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { modeById } from './content.ts'
import { errorCode, type Dictation, type DictationState, type Sample, type Tts, type TtsState } from './host.ts'
import type { Settings } from './settings.ts'
import { measure, toLines, type SpeechStats } from './speech.ts'
import { buildMessages, readReply, readStream, type Fix, type HistoryTurn, type Reply, type SessionConfig } from './tutor.ts'

export interface YouTurn {
  id: string
  role: 'you'
  text: string
  stats: SpeechStats
  typed: boolean
  /** The learner was saying the previous answer again. */
  retry: boolean
  reply: Reply | null
  /** `waiting`: nothing yet. `arriving`: the notes are being written. `failed`: the call ended without them. */
  marking: 'waiting' | 'arriving' | 'settled' | 'failed'
}

export interface TutorTurn {
  id: string
  role: 'tutor'
  text: string
  /** The whole reply as Claude wrote it, sent back as history. Null for the opening line and for a failed reply. */
  raw: string | null
  state: 'writing' | 'done' | 'failed'
  problem: string | null
}

export type Turn = YouTurn | TutorTurn

export type Phase = 'idle' | 'starting' | 'listening' | 'finishing' | 'thinking' | 'speaking'

/** Each ability is undefined while the viewer is still being asked for it, and null where it is not offered. */
export interface Abilities {
  sample: Sample | null | undefined
  dictation: Dictation | null | undefined
  tts: Tts | null | undefined
}

interface Hooks {
  /** Called once per answer when its notes are complete. */
  onMarked(fixes: Fix[]): void
  /** Called when new words arrive from the microphone. */
  onPulse(): void
}

const THINK_PROBLEMS: Record<string, string> = {
  cancelled: 'Stopped.',
  not_granted: 'Claude is switched off for this page. Turn it on in the page’s Permissions menu, then reload.',
  sampling_disabled: 'The tutor is not available for this account.',
  not_declared: 'The tutor is not available in this view.',
  capability_disabled: 'The tutor is not available in this view.',
  capability_removed: 'The tutor is not available in this view.',
  rate_limited: 'Claude is at its limit for the moment. Wait a little, then ask again.',
  queue_overflow: 'Claude is at its limit for the moment. Wait a little, then ask again.',
  session_expired: 'You are signed out. Sign in to claude.ai again, then ask again.',
  refused: 'Claude declined to answer that. Say it another way and send it again.',
  prompt_too_large: 'This session has grown too long to send. End it and start a new one.',
  empty_completion: 'Claude sent back nothing. Ask again.',
  upstream_error: 'The connection to Claude failed. Ask again.',
}

/** After these, asking again in this view cannot work. */
const THINK_ENDS = new Set(['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'])

const LISTEN_PROBLEMS: Record<string, string> = {
  not_granted: 'The microphone is switched off for this page. Turn dictation on in the page’s Permissions menu, or type your answer.',
  dismissed: 'The microphone question was closed. Press the mic to be asked again.',
  no_gesture: 'Press the mic button itself to start talking.',
  unavailable: 'Dictation is not available here. Type your answer instead.',
  rate_limited: 'Too many dictations are running on your account. Try again in a moment.',
  hidden: 'Listening stopped because this tab went out of view. What you said is kept. Press the mic to go on.',
  time_limit: 'Listening stops after an hour. What you said is kept.',
  upstream_error: 'The microphone or the speech service failed. What you said so far is kept.',
}

const VOICE_PROBLEMS: Record<string, string> = {
  no_gesture: 'The voice is paused. Press the speaker on a line to hear it.',
  rate_limited: 'The voice has reached its limit for now. The words stay on screen.',
  upstream_error: 'The voice failed on that line. The words are on screen.',
}

let sequence = 0
const nextId = (): string => `turn-${++sequence}`

const asHistory = (turn: Turn): HistoryTurn =>
  turn.role === 'you'
    ? { role: 'you', text: turn.text, words: turn.stats.words, seconds: turn.stats.seconds, typed: turn.typed, retry: turn.retry }
    : { role: 'tutor', raw: turn.raw }

export function useSession(host: Abilities, settings: Settings, hooks: Hooks) {
  const [config, setConfig] = useState<SessionConfig | null>(null)
  const [turns, setTurns] = useState<Turn[]>([])
  const [draft, setDraftState] = useState('')
  const [partial, setPartial] = useState('')
  const [dictationState, setDictationState] = useState<DictationState>('idle')
  const [voiceState, setVoiceState] = useState<TtsState>('idle')
  const [thinking, setThinking] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [retryArmed, setRetryArmed] = useState(false)
  const [listenBlocked, setListenBlocked] = useState(false)
  const [speakBlocked, setSpeakBlocked] = useState(false)
  const [thinkBlocked, setThinkBlocked] = useState(false)

  // What the asynchronous flows read after an await. React state would be one render behind there.
  const live = useRef({
    config: null as SessionConfig | null,
    turns: [] as Turn[],
    draft: '',
    /** Some of the draft came from the microphone. */
    spoke: false,
    /** The learner changed the draft by hand, so the clock no longer measures the words. */
    edited: false,
    listenedMs: 0,
    listeningSince: null as number | null,
    retry: false,
    busy: false,
    abort: null as AbortController | null,
    /** The current attempt to listen has already been explained to the learner. */
    listenExplained: false,
    language: 'en' as string | undefined,
  })

  const commit = (next: Turn[]): void => {
    live.current.turns = next
    setTurns(next)
  }

  const amend = (changes: Record<string, Partial<YouTurn> | Partial<TutorTurn>>): void => {
    commit(live.current.turns.map((turn) => (changes[turn.id] ? ({ ...turn, ...changes[turn.id] } as Turn) : turn)))
  }

  const setDraft = (text: string, byHand: boolean): void => {
    live.current.draft = text
    if (byHand) live.current.edited = true
    setDraftState(text)
  }

  const clearDraft = (): void => {
    const l = live.current
    l.draft = ''
    l.spoke = false
    l.edited = false
    l.listenedMs = 0
    l.retry = false
    setDraftState('')
    setRetryArmed(false)
  }

  // The voice

  const speak = (text: string): void => {
    const tts = host.tts
    if (!tts || speakBlocked || !text) return
    tts.speak(toLines(text), { voice: settings.voice, rate: settings.rate, language: 'en' }).catch((error: unknown) => {
      const code = errorCode(error)
      // Replaced by a newer line, stopped by the learner, or the learner has already started talking.
      if (code === 'stopped' || code === 'busy') return
      if (code === 'not_granted' || code === 'unavailable') setSpeakBlocked(true)
      else setNotice(VOICE_PROBLEMS[code] ?? VOICE_PROBLEMS.upstream_error)
    })
  }

  const stopVoice = (): void => {
    host.tts?.stop().catch((error: unknown) => {
      const code = errorCode(error)
      if (code === 'not_granted' || code === 'unavailable') setSpeakBlocked(true)
    })
  }

  // Asking Claude

  const ask = async (history: Turn[], you: YouTurn): Promise<void> => {
    const sample = host.sample
    const session = live.current.config
    if (!sample || !session) return
    const tutor: TutorTurn = { id: nextId(), role: 'tutor', text: '', raw: null, state: 'writing', problem: null }
    commit([...history, tutor])
    const abort = new AbortController()
    live.current.abort = abort
    live.current.busy = true
    setThinking(true)
    const limit = settings.maxFixes
    let voiced = false
    try {
      const result = await sample(buildMessages(session, history.map(asHistory), limit), {
        cache: false,
        signal: abort.signal,
        ...(settings.depth === 'fast' ? { modelTier: 'quick' as const } : { modelTier: 'default' as const, effort: 'low' as const }),
        onText: ({ text }) => {
          const arriving = readStream(text)
          amend({ [tutor.id]: { text: arriving.say }, [you.id]: { reply: readReply(text, limit), marking: 'arriving' } })
          // The spoken part is complete before the written notes are: start the voice now.
          if (arriving.sayDone && !voiced) {
            voiced = true
            speak(arriving.say)
          }
        },
      })
      const reply = readReply(result.text, limit)
      if (!reply.say) {
        amend({
          [tutor.id]: { state: 'failed', problem: 'The reply came back in a form this page could not read. Ask again.' },
          [you.id]: { marking: 'failed' },
        })
        return
      }
      amend({
        [tutor.id]: { text: reply.say, raw: result.text, state: 'done', problem: result.truncated ? 'This reply was cut short.' : null },
        [you.id]: { reply, marking: 'settled' },
      })
      hooks.onMarked(reply.fixes)
      if (!voiced) speak(reply.say)
    } catch (error) {
      const code = errorCode(error)
      if (THINK_ENDS.has(code)) setThinkBlocked(true)
      amend({
        // A refusal withdraws whatever had been written so far.
        [tutor.id]: { state: 'failed', problem: THINK_PROBLEMS[code] ?? THINK_PROBLEMS.upstream_error, ...(code === 'refused' ? { text: '' } : {}) },
        [you.id]: { marking: 'failed' },
      })
    } finally {
      live.current.busy = false
      live.current.abort = null
      setThinking(false)
    }
  }

  const send = (): void => {
    const l = live.current
    const text = l.draft.trim()
    if (!text || l.busy || !host.sample || !l.config) return
    // The mic may still be reporting its last stretch of listening.
    if (l.listeningSince !== null) {
      l.listenedMs += performance.now() - l.listeningSince
      l.listeningSince = null
    }
    const timed = l.spoke && !l.edited
    const you: YouTurn = {
      id: nextId(),
      role: 'you',
      text,
      stats: measure(text, timed ? l.listenedMs : null),
      typed: !l.spoke,
      retry: l.retry,
      reply: null,
      marking: 'waiting',
    }
    clearDraft()
    setNotice(null)
    void ask([...l.turns, you], you)
  }

  /** Asks again for the last answer, after a reply that failed. */
  const askAgain = (): void => {
    const l = live.current
    if (l.busy) return
    const last = l.turns[l.turns.length - 1]
    const history = last?.role === 'tutor' && last.state === 'failed' ? l.turns.slice(0, -1) : l.turns
    const you = history[history.length - 1]
    if (you?.role !== 'you') return
    const fresh: YouTurn = { ...you, reply: null, marking: 'waiting' }
    void ask([...history.slice(0, -1), fresh], fresh)
  }

  // The microphone

  const explainListening = (reason: string): void => {
    const l = live.current
    if (l.listenExplained) return
    l.listenExplained = true
    if (reason === 'unavailable' && l.language) {
      // English was asked for by name. The viewer's own language setting may still be served.
      l.language = undefined
      setNotice('Dictation did not start. Press the mic once more.')
      return
    }
    if (reason === 'not_granted' || reason === 'unavailable') setListenBlocked(true)
    setNotice(LISTEN_PROBLEMS[reason] ?? LISTEN_PROBLEMS.upstream_error)
  }

  const finishListening = async (thenSend: boolean): Promise<void> => {
    const dictation = host.dictation
    if (!dictation) return
    try {
      // Resolves once the last words have been delivered.
      await dictation.stop()
    } catch (error) {
      explainListening(errorCode(error))
      return
    }
    if (thenSend) send()
  }

  /** Sends the answer. With the mic open, it first closes the mic and waits for the last words. */
  const submit = (): void => {
    if (dictationState === 'listening' || dictationState === 'starting') void finishListening(true)
    else send()
  }

  /** Starts or stops listening. Call it straight from a click or a key press. */
  const toggleMic = (): void => {
    const dictation = host.dictation
    if (!dictation || listenBlocked) return
    if (dictationState === 'listening' || dictationState === 'starting') {
      void finishListening(settings.autoSend)
      return
    }
    if (dictationState === 'finishing' || live.current.busy) return
    // Nothing may be awaited before this call: the platform opens the microphone only straight from the press.
    // Starting to talk also ends whatever the voice was saying.
    const l = live.current
    l.listenExplained = false
    dictation.start(l.language ? { language: l.language } : undefined).catch((error: unknown) => {
      const code = errorCode(error)
      if (code !== 'stopped') explainListening(code)
    })
    setNotice(null)
  }

  const onPartial = useEffectEvent((text: string) => {
    setPartial(text)
    if (text) hooks.onPulse()
  })

  const onFinal = useEffectEvent((text: string) => {
    const l = live.current
    l.spoke = true
    setDraft(l.draft ? l.draft + text : text.trimStart(), false)
  })

  const onDictationState = useEffectEvent((state: DictationState, reason: string | undefined) => {
    const l = live.current
    const now = performance.now()
    if (state === 'listening') l.listeningSince = now
    else if (l.listeningSince !== null) {
      l.listenedMs += now - l.listeningSince
      l.listeningSince = null
    }
    setDictationState(state)
    if (state !== 'idle') return
    setPartial('')
    // `stopped` is this page's own stop, which sends from where it was pressed.
    if (!reason || reason === 'stopped') return
    if (reason === 'viewer_stopped') {
      if (settings.autoSend) send()
      return
    }
    explainListening(reason)
  })

  const dictation = host.dictation
  useEffect(() => {
    if (!dictation) return
    const stops = [
      dictation.onPartial((event) => onPartial(event.text)),
      dictation.onFinal((event) => onFinal(event.text)),
      dictation.onState((event) => onDictationState(event.state, event.reason)),
    ]
    return () => stops.forEach((stop) => stop())
  }, [dictation])

  const tts = host.tts
  useEffect(() => {
    if (!tts) return
    return tts.onState((event) => setVoiceState(event.state))
  }, [tts])

  // The session

  const begin = (session: SessionConfig): void => {
    const opener = modeById(session.mode).opener(session.prompt)
    live.current.config = session
    setConfig(session)
    clearDraft()
    setNotice(null)
    commit([{ id: nextId(), role: 'tutor', text: opener, raw: null, state: 'done', problem: null }])
    speak(opener)
  }

  const end = (): void => {
    live.current.abort?.abort()
    if (voiceState !== 'idle') stopVoice()
    if (dictationState !== 'idle') host.dictation?.stop().catch((error: unknown) => explainListening(errorCode(error)))
    live.current.config = null
    setConfig(null)
    clearDraft()
    setNotice(null)
    commit([])
  }

  /** Stops the reply being written and the line being spoken. */
  const cancel = (): void => {
    live.current.abort?.abort()
    if (voiceState !== 'idle') stopVoice()
  }

  /** Arms a second attempt at the last answer and opens the mic for it. */
  const sayAgain = (): void => {
    live.current.retry = true
    setRetryArmed(true)
    if (dictationState === 'idle') toggleMic()
  }

  const dropRetry = (): void => {
    live.current.retry = false
    setRetryArmed(false)
  }

  const phase: Phase = dictationState !== 'idle' ? dictationState : voiceState !== 'idle' ? 'speaking' : thinking ? 'thinking' : 'idle'

  return {
    config,
    turns,
    phase,
    /** A reply is still being written, even if its spoken part is already playing. */
    thinking,
    draft,
    partial,
    notice,
    retryArmed,
    canThink: host.sample === undefined ? null : host.sample !== null && !thinkBlocked,
    canListen: host.dictation === undefined ? null : host.dictation !== null && !listenBlocked,
    canSpeak: host.tts === undefined ? null : host.tts !== null && !speakBlocked,
    begin,
    end,
    setDraft: (text: string) => setDraft(text, true),
    toggleMic,
    send: submit,
    askAgain,
    cancel,
    sayAgain,
    dropRetry,
    speak,
    dismissNotice: () => setNotice(null),
  }
}

export type Session = ReturnType<typeof useSession>
