// A stand-in for the claude.ai viewer, for the dev server and the browser check only.
// It answers `claude.use(name)` with small imitations of the abilities the page calls, shaped after
// the platform's published contract (0.2.96). It proves the page's own logic, not the platform's.
// The published page never loads this file.
//
// A check can steer it through `window.__fake`:
//   script     the words the fake microphone "hears"
//   reply      the text the fake Claude answers with (a function of the turns, or a string)
//   failNext   an error code for the next call to Claude to reject with
//   without    ability names to report as missing, set before the page loads: ['dictation', 'tts', ...]
//   calls      every input the page sent to Claude
//   spoken     every text the page asked the voice to say
;(() => {
  const fake = (window.__fake = Object.assign(
    {
      script: 'so basically the cache is store the data in memory so the database are not getting every request',
      reply: null,
      failNext: null,
      without: [],
      calls: [],
      spoken: [],
      wordMs: 60,
    },
    window.__fake ?? {},
  ))

  const emitter = () => {
    const handlers = new Set()
    return {
      on(handler) {
        handlers.add(handler)
        return () => handlers.delete(handler)
      },
      emit(event) {
        for (const handler of [...handlers]) handler(event)
      },
    }
  }
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
  const reject = (code, extra) => Promise.reject({ code, message: `fake: ${code}`, ...extra })

  // Asking Claude

  const defaultReply = (turns) => {
    const last = turns[turns.length - 1].content.split('\n').pop() ?? ''
    const words = last.split(/\s+/).filter(Boolean)
    const said = words.slice(2, 8).join(' ') || 'the cache'
    return [
      '<fixes>',
      JSON.stringify([{ said, better: `${said} (fixed)`, why: 'The verb needs an s.', pattern: 'agreement' }]),
      '</fixes>',
      '<say>',
      'Good start. One fix. Say it with the right verb. Now tell me what happens when the cache is full.',
      '</say>',
      '<more>',
      JSON.stringify({
        stronger: 'A cache keeps hot data in memory. This way the database does not serve every request.',
        phrases: [{ phrase: 'this way', example: 'This way the database does not serve every request.' }],
        tech: null,
      }),
      '</more>',
    ].join('\n')
  }

  const sample = async (input, options = {}) => {
    const turns = typeof input === 'string' ? [{ role: 'user', content: input }] : input
    fake.calls.push({ turns, options: { modelTier: options.modelTier, effort: options.effort, cache: options.cache } })
    const signal = options.signal
    if (signal?.aborted) return reject('cancelled')
    if (fake.failNext) {
      const code = fake.failNext
      fake.failNext = null
      await wait(30)
      return reject(code)
    }
    const full = typeof fake.reply === 'function' ? fake.reply(turns) : (fake.reply ?? defaultReply(turns))
    let text = ''
    for (let at = 0; at < full.length; at += 24) {
      await wait(25)
      if (signal?.aborted) return reject('cancelled', text ? { text } : {})
      const delta = full.slice(at, at + 24)
      text += delta
      if (text.trim()) options.onText?.({ text, delta })
    }
    return { text: full, truncated: false, modelTierApplied: options.modelTier ?? 'default' }
  }

  // The microphone

  const dictation = (() => {
    const partial = emitter()
    const final = emitter()
    const stateChange = emitter()
    let state = 'idle'
    let run = 0
    let pending = ''
    const set = (next, reason) => {
      state = next
      stateChange.emit(reason ? { state, reason } : { state })
    }
    const hear = async (mine) => {
      const words = fake.script.split(/\s+/).filter(Boolean)
      let phrase = []
      for (const word of words) {
        await wait(fake.wordMs)
        if (run !== mine || state !== 'listening') return
        phrase.push(word)
        pending = phrase.join(' ')
        partial.emit({ text: pending })
        if (phrase.length === 6) {
          final.emit({ text: ` ${pending}` })
          partial.emit({ text: '' })
          pending = ''
          phrase = []
        }
      }
    }
    return {
      async start() {
        if (state !== 'idle') return
        const mine = ++run
        set('starting')
        await wait(40)
        if (run !== mine) return reject('stopped')
        set('listening')
        void hear(mine)
      },
      async stop() {
        if (state === 'idle') return
        run++
        set('finishing')
        await wait(40)
        if (pending) {
          final.emit({ text: ` ${pending}` })
          pending = ''
        }
        partial.emit({ text: '' })
        set('idle', 'stopped')
      },
      active: () => state !== 'idle',
      onPartial: partial.on,
      onFinal: final.on,
      onState: stateChange.on,
    }
  })()

  // The voice

  const tts = (() => {
    const stateChange = emitter()
    let state = 'idle'
    let reading = 0
    let settle = null
    const set = (next, reason) => {
      state = next
      stateChange.emit(reason ? { state, reason } : { state })
    }
    const end = (reason) => {
      const pending = settle
      settle = null
      if (state !== 'idle') set('idle', reason)
      pending?.({ code: 'stopped', message: `fake: ${reason}`, reason })
    }
    return {
      async speak(what) {
        if (dictation.active()) return reject('busy')
        const text = typeof what === 'string' ? what : what.map((line) => line.text).join(' ')
        if (!text.trim()) return reject('invalid_argument')
        fake.spoken.push(text)
        if (settle) end('replaced')
        const mine = ++reading
        set('starting')
        const stopped = new Promise((_, fail) => (settle = fail))
        const played = (async () => {
          await wait(30)
          if (reading !== mine) return
          set('speaking')
          const ms = Math.min(1200, 200 + text.length * 6)
          await wait(ms)
          if (reading !== mine) return
          settle = null
          set('idle', 'completed')
          return { playedMs: ms }
        })()
        return Promise.race([played, stopped])
      },
      async stop() {
        reading++
        end('stopped')
      },
      active: () => state !== 'idle',
      onState: stateChange.on,
    }
  })()

  // The store

  const db = (() => {
    const docs = new Map()
    const listeners = new Map()
    const snapshot = (path) => {
      const data = docs.get(path)
      return { id: path.split('/').pop(), exists: data !== undefined, data: () => data, metadata: { fromCache: false, hasPendingWrites: false } }
    }
    const notify = (path) => {
      for (const next of listeners.get(path) ?? []) next(snapshot(path))
    }
    fake.docs = docs
    return {
      doc(path) {
        if (path.split('/').length % 2 !== 0) throw new TypeError(`fake db: a document path needs an even number of segments: ${path}`)
        return {
          async get() {
            return snapshot(path)
          },
          async set(data) {
            await wait(10)
            docs.set(path, JSON.parse(JSON.stringify(data)))
            notify(path)
          },
          onSnapshot(next) {
            const set = listeners.get(path) ?? new Set()
            listeners.set(path, set)
            set.add(next)
            setTimeout(() => set.has(next) && next(snapshot(path)), 20)
            return () => set.delete(next)
          },
        }
      },
    }
  })()

  const user = { id: async () => 'fake-user' }

  const abilities = { sample, dictation, tts, db, user }
  window.claude = {
    use: async (name) => {
      await wait(15)
      return fake.without.includes(name) ? null : (abilities[name] ?? null)
    },
  }
})()
