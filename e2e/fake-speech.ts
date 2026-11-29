/**
 * A scripted stand-in for the browser's Web Speech API, so voice flows can be
 * tested end to end without a microphone or speakers.
 *
 *  - SpeechRecognition: each start() "hears" the next line from `heard`
 *    (or reports no-speech when the list is empty).
 *  - speechSynthesis: records every utterance (text, language, voice, rate)
 *    in window.__spoken and finishes it immediately.
 */
import type { Page } from '@playwright/test'

export interface Spoken {
  text: string
  lang: string
  voice?: string
  rate: number
}

export async function installFakeSpeech(page: Page, heard: string[] = [], opts: { recognition?: boolean } = {}) {
  await page.addInitScript(
    ({ queue, recognition }) => {
      const w = window as unknown as Record<string, unknown> & { __spoken: unknown[]; __heard: string[] }
      w.__spoken = []
      w.__heard = [...queue]

      if (recognition) {
        class FakeRecognition {
          lang = ''
          interimResults = false
          continuous = false
          maxAlternatives = 1
          onresult: ((e: unknown) => void) | null = null
          onerror: ((e: unknown) => void) | null = null
          onend: (() => void) | null = null
          start() {
            w.__recLang = this.lang
            setTimeout(() => {
              const text = w.__heard.shift()
              if (text === undefined) {
                this.onerror?.({ error: 'no-speech' })
              } else if (text.startsWith('!')) {
                // "!not-allowed" etc. simulates a recognition error, such as a blocked microphone.
                this.onerror?.({ error: text.slice(1) })
              } else {
                const result = Object.assign([{ transcript: text }], { isFinal: true })
                this.onresult?.({ resultIndex: 0, results: { length: 1, 0: result } })
              }
              this.onend?.()
            }, 120)
          }
          stop() {}
          abort() {}
        }
        w.SpeechRecognition = FakeRecognition
        w.webkitSpeechRecognition = FakeRecognition
      } else {
        delete w.SpeechRecognition
        delete w.webkitSpeechRecognition
      }

      const voices = [
        { name: 'Microsoft Hemant - Hindi (India)', lang: 'hi-IN', voiceURI: 'hemant' },
        { name: 'Google हिन्दी', lang: 'hi-IN', voiceURI: 'google-hi' },
        { name: 'Microsoft Ravi - English (India)', lang: 'en-IN', voiceURI: 'ravi' },
        { name: 'Microsoft Neerja Online (Natural) - English (India)', lang: 'en-IN', voiceURI: 'neerja' },
      ]
      class FakeUtterance {
        text: string
        lang = ''
        voice: { name: string } | null = null
        rate = 1
        pitch = 1
        onend: (() => void) | null = null
        onerror: (() => void) | null = null
        constructor(text: string) {
          this.text = text
        }
      }
      const synth = {
        getVoices: () => voices,
        speak(u: FakeUtterance) {
          w.__spoken.push({ text: u.text, lang: u.lang, voice: u.voice?.name, rate: u.rate })
          setTimeout(() => u.onend?.(), 20)
        },
        cancel() {},
        addEventListener() {},
        removeEventListener() {},
      }
      Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true })
      w.SpeechSynthesisUtterance = FakeUtterance
    },
    { queue: heard, recognition: opts.recognition ?? true },
  )
}

export async function spoken(page: Page): Promise<Spoken[]> {
  return page.evaluate(() => (window as unknown as { __spoken: Spoken[] }).__spoken)
}
