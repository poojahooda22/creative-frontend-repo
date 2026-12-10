// How the tutor sounds and how hard it marks. A per-browser convenience, so it lives in browser storage.
import { useState } from 'react'
import { z } from 'zod'

const settingsSchema = z.object({
  voice: z.enum(['buttery', 'airy', 'glassy', 'rounded']).catch('buttery'),
  /** The tutor's speaking pace. 1 is the voice's own pace. */
  rate: z.number().min(0.7).max(1.3).catch(0.95),
  /** `fast` answers almost at once. `careful` thinks first and takes several seconds longer. */
  depth: z.enum(['fast', 'careful']).catch('fast'),
  /** The most fixes the tutor gives for one answer. */
  maxFixes: z.number().int().min(1).max(4).catch(3),
  /** Send the answer as soon as the mic stops, with no extra press. */
  autoSend: z.boolean().catch(true),
})

export type Settings = z.infer<typeof settingsSchema>

const KEY = 'out-loud:settings:v1'

function load(): Settings {
  try {
    return settingsSchema.parse(JSON.parse(localStorage.getItem(KEY) ?? '{}'))
  } catch {
    // Storage can be blocked or hold something unreadable. The defaults are a complete, working setup.
    return settingsSchema.parse({})
  }
}

export function useSettings(): [Settings, (patch: Partial<Settings>) => void] {
  const [settings, setSettings] = useState(load)
  const update = (patch: Partial<Settings>): void => {
    const next = { ...settings, ...patch }
    setSettings(next)
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      // Not saved: the choice still holds until the page closes.
    }
  }
  return [settings, update]
}
