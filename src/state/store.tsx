/**
 * App state: the conversation, saved schemes, document checklists and the
 * demo application tracker. Everything lives in this browser's localStorage;
 * nothing is sent anywhere. Stored data is validated on load so a tampered
 * or outdated value can never crash the app.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react'
import { configureVoice, type VoiceSettings } from '../voice/speech'
import { INITIAL_CONVO, editProfile, respond, skipQuestion, type BotReply, type ConvoState } from '../engine/conversation'
import { evaluateAll, getScheme, groupMatches, type GroupedMatches } from '../engine/eligibility'
import { redactSecrets } from '../engine/parser'
import { STRINGS, type Strings } from '../i18n'
import type { Lang, Profile } from '../data/types'

export type Message =
  | { id: string; from: 'user'; text: string }
  /** reply === null is the greeting */
  | { id: string; from: 'bot'; reply: BotReply | null }

export interface Application {
  schemeId: string
  ref: string
  /** 0 Applied · 1 Verification · 2 Approved · 3 Paid */
  step: number
  appliedAt: string
}

export interface AppState {
  lang: Lang
  convo: ConvoState
  messages: Message[]
  saved: string[]
  docs: Record<string, number[]>
  applications: Application[]
  voice: VoiceSettings
}

const STORAGE_KEY = 'yojana-finder:v1'
const MAX_MESSAGES = 60
const GREETING: Message = { id: 'greeting', from: 'bot', reply: null }

export const initialState: AppState = {
  lang: 'hi',
  convo: INITIAL_CONVO,
  messages: [GREETING],
  saved: [],
  docs: {},
  applications: [],
  voice: { voice: {}, rate: 'normal' },
}

type Action =
  | { type: 'lang'; lang: Lang }
  | { type: 'turn'; userText: string | null; convo: ConvoState; reply: BotReply }
  | { type: 'profile'; profile: Profile }
  | { type: 'reset' }
  | { type: 'toggleSave'; id: string }
  | { type: 'toggleDoc'; id: string; index: number }
  | { type: 'apply'; id: string }
  | { type: 'setRef'; id: string; ref: string }
  | { type: 'advance'; id: string }
  | { type: 'removeApp'; id: string }
  | { type: 'voice'; voice: VoiceSettings }
  | { type: 'clearAll' }

let counter = 0
const newId = () => `${Date.now().toString(36)}-${(counter++).toString(36)}`

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'lang':
      return { ...state, lang: action.lang }
    case 'turn': {
      const added: Message[] = []
      if (action.userText !== null) added.push({ id: newId(), from: 'user', text: action.userText })
      added.push({ id: newId(), from: 'bot', reply: action.reply })
      return { ...state, convo: action.convo, messages: [...state.messages, ...added].slice(-MAX_MESSAGES) }
    }
    case 'profile':
      return { ...state, convo: editProfile(state.convo, action.profile) }
    case 'reset':
      return { ...state, convo: INITIAL_CONVO, messages: [GREETING] }
    case 'toggleSave':
      return {
        ...state,
        saved: state.saved.includes(action.id) ? state.saved.filter((s) => s !== action.id) : [...state.saved, action.id],
      }
    case 'toggleDoc': {
      const current = state.docs[action.id] ?? []
      const next = current.includes(action.index) ? current.filter((i) => i !== action.index) : [...current, action.index]
      return { ...state, docs: { ...state.docs, [action.id]: next } }
    }
    case 'apply':
      if (state.applications.some((a) => a.schemeId === action.id)) return state
      return {
        ...state,
        applications: [...state.applications, { schemeId: action.id, ref: '', step: 0, appliedAt: new Date().toISOString() }],
      }
    case 'setRef':
      return {
        ...state,
        applications: state.applications.map((a) => (a.schemeId === action.id ? { ...a, ref: sanitizeRef(action.ref) } : a)),
      }
    case 'advance':
      return {
        ...state,
        applications: state.applications.map((a) => (a.schemeId === action.id ? { ...a, step: Math.min(a.step + 1, 3) } : a)),
      }
    case 'removeApp':
      return { ...state, applications: state.applications.filter((a) => a.schemeId !== action.id) }
    case 'voice':
      return { ...state, voice: action.voice }
    case 'clearAll':
      // Forget everything about the person; keep only the language they use.
      return { ...initialState, lang: state.lang }
  }
}

/** Reference numbers: letters, digits, dash and slash only, 30 characters at most. */
export function sanitizeRef(raw: string): string {
  return raw.replace(/[^A-Za-z0-9/-]/g, '').slice(0, 30)
}

// ── Persistence with validation ────────────────────────────────────────────

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isStrArr = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string')

/** Accept only well-formed stored data; anything else falls back to defaults. */
export function loadState(raw: string | null): AppState {
  if (!raw) return initialState
  try {
    const data: unknown = JSON.parse(raw)
    if (!isObj(data)) return initialState
    const lang: Lang = data.lang === 'en' ? 'en' : 'hi'
    const saved = isStrArr(data.saved) ? data.saved.filter((id) => getScheme(id)) : []
    const docs: Record<string, number[]> = {}
    if (isObj(data.docs)) {
      for (const [id, list] of Object.entries(data.docs)) {
        if (getScheme(id) && Array.isArray(list)) docs[id] = list.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < 20)
      }
    }
    const applications: Application[] = Array.isArray(data.applications)
      ? data.applications
          .filter((a): a is Application => isObj(a) && typeof a.schemeId === 'string' && !!getScheme(a.schemeId))
          .map((a) => ({
            schemeId: a.schemeId,
            ref: sanitizeRef(String(a.ref ?? '')),
            step: Math.max(0, Math.min(3, Number.isInteger(a.step) ? a.step : 0)),
            appliedAt: typeof a.appliedAt === 'string' && !Number.isNaN(Date.parse(a.appliedAt)) ? a.appliedAt : new Date().toISOString(),
          }))
      : []
    // The conversation is restored only if it is structurally sound.
    let convo = INITIAL_CONVO
    let messages: Message[] = [GREETING]
    if (isObj(data.convo) && isObj(data.convo.profile) && Array.isArray(data.messages)) {
      const c = data.convo
      convo = {
        profile: c.profile as Profile,
        asked: isStrArr(c.asked) ? (c.asked.filter((f) => ['age', 'ownsLand', 'monthlyIncome'].includes(f)) as ConvoState['asked']) : [],
        pending: c.pending === 'age' || c.pending === 'ownsLand' || c.pending === 'monthlyIncome' ? c.pending : null,
        retried: c.retried === true,
        tour: loadTour(c.tour),
      }
      messages = (data.messages as unknown[])
        .filter(
          (m): m is Message =>
            isObj(m) && typeof m.id === 'string' &&
            ((m.from === 'user' && typeof m.text === 'string') || (m.from === 'bot' && (m.reply === null || isObj(m.reply)))),
        )
        .slice(-MAX_MESSAGES)
      if (!messages.length) messages = [GREETING]
    }
    const v = isObj(data.voice) ? data.voice : {}
    const voiceMap: VoiceSettings['voice'] = {}
    if (isObj(v.voice)) {
      for (const l of ['hi', 'en'] as const) {
        const uri = v.voice[l]
        if (typeof uri === 'string' && uri.length < 200) voiceMap[l] = uri
      }
    }
    const voice: VoiceSettings = { voice: voiceMap, rate: v.rate === 'slow' ? 'slow' : 'normal' }
    return { lang, convo, messages, saved, docs, applications, voice }
  } catch {
    return initialState
  }
}

const TOUR_PARTS = ['offer', 'summary', 'documents', 'apply'] as const

/** A stored tour position, only if it is well formed. */
function loadTour(v: unknown): ConvoState['tour'] {
  if (!isObj(v) || !Number.isInteger(v.at) || (v.at as number) < -1 || (v.at as number) > 50) return null
  const part = TOUR_PARTS.find((p) => p === v.part)
  return part ? { at: v.at as number, part } : null
}

function saveState(state: AppState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Private mode or storage full: the app keeps working without persistence.
  }
}

function readStorage(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

// ── Context ────────────────────────────────────────────────────────────────

interface Store {
  state: AppState
  t: Strings
  grouped: GroupedMatches
  /** Handle something the person said or typed. Returns the reply for call mode. */
  say: (text: string) => BotReply
  skip: () => BotReply
  setLang: (lang: Lang) => void
  setProfile: (profile: Profile) => void
  reset: () => void
  toggleSave: (id: string) => void
  toggleDoc: (id: string, index: number) => void
  apply: (id: string) => void
  setRef: (id: string, ref: string) => void
  advance: (id: string) => void
  removeApp: (id: string) => void
  setVoice: (voice: VoiceSettings) => void
  clearAll: () => void
  /** A short confirmation shown for a few seconds ("Saved"). */
  toast: { id: number; text: string } | null
  notify: (text: string) => void
}

const StoreContext = createContext<Store | null>(null)
const EMPTY_GROUPS: GroupedMatches = { eligible: [], check: [], notEligible: [] }

export function StoreProvider({ children, initial }: { children: ReactNode; initial?: AppState }) {
  const [state, dispatch] = useReducer(reducer, initial ?? null, (init) => init ?? loadState(readStorage()))
  const stateRef = useRef(state)

  useEffect(() => {
    stateRef.current = state
    saveState(state)
  }, [state])
  useEffect(() => {
    document.documentElement.lang = state.lang
  }, [state.lang])
  useEffect(() => configureVoice(state.voice), [state.voice])

  const [toast, setToast] = useState<{ id: number; text: string } | null>(null)
  const notify = useCallback((text: string) => setToast({ id: Date.now(), text }), [])
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 2600)
    return () => clearTimeout(timer)
  }, [toast])

  const say = useCallback((text: string) => {
    const clean = text.trim().slice(0, 500)
    const turn = respond(stateRef.current.convo, clean)
    // Keep the ref in step so two quick utterances never read stale state.
    stateRef.current = { ...stateRef.current, convo: turn.state }
    // Never keep an ID number or OTP, even in the visible chat.
    dispatch({ type: 'turn', userText: redactSecrets(clean), convo: turn.state, reply: turn.reply })
    // "English mein bolo": switch language by voice.
    if (turn.reply.switchLang && turn.reply.switchLang !== stateRef.current.lang) {
      stateRef.current = { ...stateRef.current, lang: turn.reply.switchLang }
      dispatch({ type: 'lang', lang: turn.reply.switchLang })
    }
    // "Save karo" while hearing about a scheme saves it, without a tap.
    const talk = turn.reply.scheme
    if (talk?.part === 'saved' && !stateRef.current.saved.includes(talk.id)) {
      stateRef.current = { ...stateRef.current, saved: [...stateRef.current.saved, talk.id] }
      dispatch({ type: 'toggleSave', id: talk.id })
    }
    return turn.reply
  }, [])

  const skip = useCallback(() => {
    const turn = skipQuestion(stateRef.current.convo)
    stateRef.current = { ...stateRef.current, convo: turn.state }
    dispatch({ type: 'turn', userText: null, convo: turn.state, reply: turn.reply })
    return turn.reply
  }, [])

  // Nothing said yet means nothing to show, not "everything needs a check".
  const grouped = useMemo(
    () => (Object.keys(state.convo.profile).length ? groupMatches(evaluateAll(state.convo.profile)) : EMPTY_GROUPS),
    [state.convo.profile],
  )

  const store = useMemo<Store>(
    () => ({
      state,
      t: STRINGS[state.lang],
      grouped,
      say,
      skip,
      setLang: (lang) => dispatch({ type: 'lang', lang }),
      setProfile: (profile) => dispatch({ type: 'profile', profile }),
      reset: () => dispatch({ type: 'reset' }),
      toggleSave: (id) => dispatch({ type: 'toggleSave', id }),
      toggleDoc: (id, index) => dispatch({ type: 'toggleDoc', id, index }),
      apply: (id) => dispatch({ type: 'apply', id }),
      setRef: (id, ref) => dispatch({ type: 'setRef', id, ref }),
      advance: (id) => dispatch({ type: 'advance', id }),
      removeApp: (id) => dispatch({ type: 'removeApp', id }),
      setVoice: (voice) => dispatch({ type: 'voice', voice }),
      clearAll: () => dispatch({ type: 'clearAll' }),
      toast,
      notify,
    }),
    [state, grouped, say, skip, toast, notify],
  )

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>
}

export function useStore(): Store {
  const store = useContext(StoreContext)
  if (!store) throw new Error('useStore must be used inside <StoreProvider>')
  return store
}
