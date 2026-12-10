// The page's voice, ears and brain are abilities the claude.ai viewer lends to a published artifact.
// Each one is reached through `claude.use(name)` and resolves null where this view cannot run it
// (another browser, a pop-out window, a copy of the page opened outside claude.ai).
// The shapes below cover only the members this page calls.

export type Unsubscribe = () => void

// Asking Claude

export interface SampleMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface SampleOptions {
  onText?: (update: { text: string; delta: string }) => void
  signal?: AbortSignal
  modelTier?: 'default' | 'complex' | 'quick'
  effort?: 'low' | 'medium' | 'high'
  cache?: boolean
}

export type Sample = (input: string | SampleMessage[], options?: SampleOptions) => Promise<{ text: string; truncated: boolean }>

// Speech to text

export type DictationState = 'idle' | 'starting' | 'listening' | 'finishing'

export interface Dictation {
  start(options?: { language?: string }): Promise<void>
  stop(): Promise<void>
  onPartial(handler: (event: { text: string }) => void): Unsubscribe
  onFinal(handler: (event: { text: string }) => void): Unsubscribe
  onState(handler: (event: { state: DictationState; reason?: string }) => void): Unsubscribe
}

// Text to speech

export type Voice = 'buttery' | 'airy' | 'glassy' | 'rounded'
export type TtsState = 'idle' | 'starting' | 'speaking' | 'paused'

export interface Tts {
  speak(what: string | { text: string }[], options?: { voice?: Voice; rate?: number; language?: string }): Promise<{ playedMs: number }>
  stop(): Promise<void>
  onState(handler: (event: { state: TtsState; reason?: string }) => void): Unsubscribe
}

// The document store

export interface DocSnapshot {
  exists: boolean
  data(): Record<string, unknown> | undefined
  metadata: { fromCache: boolean; hasPendingWrites: boolean }
}

export interface DocRef {
  set(data: Record<string, unknown>): Promise<void>
  onSnapshot(next: (snapshot: DocSnapshot) => void, error?: (error: { code: string; message: string }) => void): Unsubscribe
}

export interface Db {
  doc(path: string): DocRef
}

export interface User {
  id(): Promise<string | null>
}

interface CapabilityMap {
  sample: Sample
  dictation: Dictation
  tts: Tts
  db: Db
  user: User
}

declare global {
  interface Window {
    claude?: { use: (name: string) => Promise<unknown> }
  }
}

/** One ability of the viewer, or null where this view does not offer it. Absence is the documented signal, not a failure. */
export async function use<K extends keyof CapabilityMap>(name: K): Promise<CapabilityMap[K] | null> {
  const host = window.claude
  if (!host || typeof host.use !== 'function') return null
  const ability = await host.use(name).catch(() => null)
  return (ability as CapabilityMap[K] | null) ?? null
}

/** The `code` the platform puts on every rejection, or '' for anything else. */
export function errorCode(error: unknown): string {
  if (typeof error !== 'object' || error === null) return ''
  const code = (error as { code?: unknown }).code
  return typeof code === 'string' ? code : ''
}
