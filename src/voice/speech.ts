/**
 * Voice in and voice out, using only what the browser provides:
 *   - SpeechRecognition (hi-IN / en-IN) with a live interim transcript
 *   - speechSynthesis for reading every answer aloud
 * No API key and no server. When either is missing the UI falls back to
 * typing and on-screen text, so the app always works.
 */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { Lang } from '../data/types'
import { toSpeech } from '../engine/text'

// ── Minimal typings (the Web Speech API is not in every lib.dom) ───────────

interface RecognitionResult {
  readonly isFinal: boolean
  [index: number]: { transcript: string }
}
interface RecognitionEvent {
  resultIndex: number
  results: { length: number; [index: number]: RecognitionResult }
}
interface Recognition {
  lang: string
  interimResults: boolean
  continuous: boolean
  maxAlternatives: number
  start(): void
  stop(): void
  abort(): void
  onresult: ((e: RecognitionEvent) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
}
type RecognitionCtor = new () => Recognition

function recognitionCtor(): RecognitionCtor | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export const recognitionSupported = (): boolean => recognitionCtor() !== null
export const synthesisSupported = (): boolean => typeof window !== 'undefined' && 'speechSynthesis' in window

export type MicError = 'unsupported' | 'denied' | 'no-speech' | 'other'

const LOCALE: Record<Lang, string> = { hi: 'hi-IN', en: 'en-IN' }

interface RecognitionOptions {
  onFinal: (text: string) => void
  onError?: (error: MicError) => void
}

/** Push-to-talk speech recognition with a live transcript. */
export function useSpeechRecognition(lang: Lang, { onFinal, onError }: RecognitionOptions) {
  const [listening, setListening] = useState(false)
  const [interim, setInterim] = useState('')
  const [error, setError] = useState<MicError | null>(null)
  const recRef = useRef<Recognition | null>(null)
  const callbacks = useRef({ onFinal, onError })
  useEffect(() => {
    callbacks.current = { onFinal, onError }
  })

  const fail = useCallback((err: MicError) => {
    setError(err)
    callbacks.current.onError?.(err)
  }, [])

  const stop = useCallback(() => recRef.current?.stop(), [])

  const start = useCallback(() => {
    const Ctor = recognitionCtor()
    if (!Ctor) return fail('unsupported')
    stopSpeaking() // never listen to ourselves
    recRef.current?.abort()

    const rec = new Ctor()
    rec.lang = LOCALE[lang]
    rec.interimResults = true
    rec.continuous = false
    rec.maxAlternatives = 1
    let finalText = ''
    let failed = false

    rec.onresult = (e) => {
      let live = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i]
        if (r.isFinal) finalText += r[0].transcript
        else live += r[0].transcript
      }
      setInterim(`${finalText} ${live}`.trim())
    }
    rec.onerror = (e) => {
      if (e.error === 'aborted') return
      failed = true
      fail(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'denied' : e.error === 'no-speech' ? 'no-speech' : 'other')
    }
    rec.onend = () => {
      setListening(false)
      setInterim('')
      if (recRef.current === rec) recRef.current = null
      const text = finalText.trim()
      if (text) callbacks.current.onFinal(text)
      else if (!failed) fail('no-speech')
    }

    setError(null)
    setInterim('')
    recRef.current = rec
    try {
      rec.start()
      setListening(true)
    } catch {
      fail('other')
    }
  }, [lang, fail])

  /** Stop without delivering a result (leaving the screen, ending a call). */
  const cancel = useCallback(() => {
    const rec = recRef.current
    if (!rec) return
    rec.onend = null
    rec.onerror = null
    rec.abort()
    recRef.current = null
    setListening(false)
    setInterim('')
  }, [])

  useEffect(() => cancel, [cancel])

  return {
    supported: recognitionSupported(),
    listening,
    interim,
    error,
    start,
    stop,
    cancel,
    clearError: useCallback(() => setError(null), []),
  }
}

// ── Speech synthesis ───────────────────────────────────────────────────────

let speaking = false
const listeners = new Set<() => void>()
function setSpeaking(v: boolean) {
  speaking = v
  listeners.forEach((l) => l())
}

/** Re-renders when the app starts or stops reading aloud. */
export function useSpeaking(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => speaking,
    () => false,
  )
}

// ── Choosing a friendly voice ──────────────────────────────────────────────

/** Known female voices across Chrome, Edge, Android, macOS and Windows. */
const FEMALE = /(swara|neerja|kalpana|heera|lekha|veena|aditi|raveena|kajal|sangeeta|ananya|female|zira|samantha|aria|jenny|sonia|libby|google हिन्दी|google hindi|google uk english female|google us english)/i
const MALE = /(hemant|ravi|prabhat|madhur|rishi|aarav|kunal|david|mark|guy|ryan|daniel|george|\bmale)/i
const NATURAL = /(natural|neural|online|enhanced|premium|google)/i

/** Higher is better: right language, female, natural-sounding. */
export function scoreVoice(v: Pick<SpeechSynthesisVoice, 'name' | 'lang'>, lang: Lang): number {
  const vl = v.lang.replace('_', '-').toLowerCase()
  let score = 0
  if (vl === LOCALE[lang].toLowerCase()) score += 100
  else if (vl.startsWith(lang)) score += 60
  else return -1000
  if (FEMALE.test(v.name)) score += 40
  if (MALE.test(v.name)) score -= 60
  if (NATURAL.test(v.name)) score += 20
  return score
}

export interface VoiceSettings {
  /** voiceURI chosen per language; empty means "best available". */
  voice: Partial<Record<Lang, string>>
  rate: 'slow' | 'normal'
}

let settings: VoiceSettings = { voice: {}, rate: 'normal' }
export function configureVoice(next: VoiceSettings) {
  settings = next
}

const RATE = { slow: 0.8, normal: 0.95 }

/** Voices for a language, best first. */
export function voicesFor(lang: Lang): SpeechSynthesisVoice[] {
  if (!synthesisSupported()) return []
  return window.speechSynthesis
    .getVoices()
    .filter((v) => scoreVoice(v, lang) > -1000)
    .sort((a, b) => scoreVoice(b, lang) - scoreVoice(a, lang))
}

function pickVoice(lang: Lang): SpeechSynthesisVoice | undefined {
  const list = voicesFor(lang)
  const chosen = settings.voice[lang]
  return (chosen && list.find((v) => v.voiceURI === chosen)) || list[0]
}

/** Re-renders when the browser finishes loading its voice list (it loads lazily). */
export function useVoices(lang: Lang): SpeechSynthesisVoice[] {
  const [list, setList] = useState<SpeechSynthesisVoice[]>(() => voicesFor(lang))
  useEffect(() => {
    if (!synthesisSupported()) return
    const update = () => setList(voicesFor(lang))
    update()
    window.speechSynthesis.addEventListener('voiceschanged', update)
    return () => window.speechSynthesis.removeEventListener('voiceschanged', update)
  }, [lang])
  return list
}

/** Split long text into sentence chunks; some engines cut off long utterances. */
export function speechChunks(text: string): string[] {
  const out: string[] = []
  for (const sentence of text.split(/(?<=[.!?।])\s+/)) {
    if (sentence.length <= 200) out.push(sentence)
    else out.push(...(sentence.match(/.{1,200}(?:\s|$)/g) ?? [sentence]))
  }
  return out.map((s) => s.trim()).filter(Boolean)
}

let endTimer: ReturnType<typeof setTimeout> | undefined
let generation = 0

/**
 * Read text aloud. `onDone` fires once when reading finishes, even when the
 * browser has no voice or never fires `onend` (keeps call mode moving).
 * It does not fire if reading is stopped by stopSpeaking() or a newer speak().
 */
export function speak(text: string, lang: Lang, onDone?: () => void): void {
  stopSpeaking()
  const mine = ++generation
  const done = () => {
    if (mine !== generation) return
    generation++
    clearTimeout(endTimer)
    setSpeaking(false)
    onDone?.()
  }
  if (!synthesisSupported() || !text.trim()) {
    done()
    return
  }
  const synth = window.speechSynthesis
  const voice = pickVoice(lang)
  const parts = speechChunks(toSpeech(text, lang))
  parts.forEach((part, i) => {
    const u = new SpeechSynthesisUtterance(part)
    u.lang = LOCALE[lang]
    if (voice) u.voice = voice
    u.rate = RATE[settings.rate]
    u.pitch = 1.05 // a touch brighter and warmer
    if (i === parts.length - 1) {
      u.onend = done
      u.onerror = done
    }
    synth.speak(u)
  })
  setSpeaking(true)
  // Safety net: about 90 ms per character (more when slow) plus slack.
  endTimer = setTimeout(done, 1500 + text.length * (settings.rate === 'slow' ? 115 : 90))
}

export function stopSpeaking(): void {
  generation++
  clearTimeout(endTimer)
  if (synthesisSupported()) window.speechSynthesis.cancel()
  if (speaking) setSpeaking(false)
}

// Some browsers load voices lazily; asking early warms the list.
if (synthesisSupported()) window.speechSynthesis.getVoices()
