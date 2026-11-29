/**
 * Talk screen: a hands-free conversation with Sahayika.
 *
 * One tap on the mic starts it; after that she listens, answers aloud and
 * listens again on her own, like a phone call, until the person says "bas"
 * or "bye", taps the mic to pause, or stays silent twice. Every reply is also
 * shown in the chat, and typing and example cards still work without a mic.
 */
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Keyboard, Mic, Pause, Phone, Volume2, VolumeX } from 'lucide-react'
import { LogoMark } from '../components/icons'
import { ProfileChips } from '../components/ProfileChips'
import { SchemeList } from '../components/SchemeRow'
import { Button, CategoryIcon, LinkButton, TrustNote } from '../components/ui'
import type { Lang, SchemeCategory } from '../data/types'
import { EXAMPLES, greeting, greetingParts, renderReply } from '../i18n'
import { href, navigate } from '../router'
import { useStore, type Message } from '../state/store'
import {
  speak,
  speechChunks,
  stopSpeaking,
  useSpeaking,
  useSpeechProgress,
  useSpeechRecognition,
  type MicError,
} from '../voice/speech'

type BotMessage = Extract<Message, { from: 'bot' }>

/** The picture on each example story card, in the same order as EXAMPLES. */
const PERSONA_ICONS: SchemeCategory[] = ['farming', 'health', 'work', 'mother']

/** Pause before listening again, so the mic never catches the tail of our own voice. */
const LISTEN_DELAY_MS = 300

function lastBotId(messages: Message[]): string | null {
  for (let i = messages.length - 1; i >= 0; i--) if (messages[i].from === 'bot') return messages[i].id
  return null
}

const botText = (m: BotMessage, lang: Lang) => (m.reply ? renderReply(m.reply, lang) : greeting(lang))

/** The reply before a "say that again", so it can be read out once more. */
function previousBotText(messages: Message[], lang: Lang): string {
  for (let i = messages.length - 2; i >= 0; i--) {
    const m = messages[i]
    if (m.from === 'bot' && !m.reply?.repeat) return botText(m, lang)
  }
  return ''
}

/** Three indigo bars while Sahayika speaks: a visible "she is talking". */
function SpeakingBars() {
  return (
    <span aria-hidden="true" className="inline-flex h-4 items-center gap-[3px]">
      {[0, 0.2, 0.4].map((d) => (
        <span key={d} className="h-full w-[3px] origin-center animate-wave rounded-full bg-brand" style={{ animationDelay: `${d}s` }} />
      ))}
    </span>
  )
}

/** Five bars that move while the mic is open: a visible "I am listening". */
function Waveform() {
  return (
    <span aria-hidden="true" className="inline-flex h-5 items-center gap-[3px]">
      {[0, 0.15, 0.3, 0.45, 0.6].map((d) => (
        <span key={d} className="h-full w-[3px] origin-center animate-wave rounded-full bg-turmeric" style={{ animationDelay: `${d}s` }} />
      ))}
    </span>
  )
}

/**
 * Live captions: the sentence being read aloud is highlighted, so people who
 * read slowly can follow along. `offset` is where this text starts in what
 * is being read (the hero greeting is split across two elements).
 */
function Caption({ text, active, offset = 0 }: { text: string; active: number | null; offset?: number }) {
  if (active === null) return <>{text}</>
  const parts = speechChunks(text)
  return (
    <>
      {parts.map((part, i) => (
        <span
          key={i}
          className={
            i + offset === active
              ? '-mx-1 rounded-md bg-turmeric-soft box-decoration-clone px-1 text-ink shadow-[inset_0_-3px_0_#e8a317]'
              : undefined
          }
        >
          {part}
          {i < parts.length - 1 ? ' ' : ''}
        </span>
      ))}
    </>
  )
}

export function Home() {
  const { state, t, say, skip, reset, grouped } = useStore()
  const { lang, messages, convo } = state
  const speakingNow = useSpeaking()
  const progress = useSpeechProgress()
  const activeFor = (id: string) => (progress?.key === id ? progress.index : null)
  const [typing, setTyping] = useState(false)
  const [draft, setDraft] = useState('')
  const endRef = useRef<HTMLDivElement>(null)
  // Replies restored from an earlier visit are not read out again.
  const spokenId = useRef<string | null>(lastBotId(messages))

  // ── The hands-free loop ──────────────────────────────────────────────────
  const [live, setLiveState] = useState(false)
  /** The voice loop has run at least once, so "paused" (not "tap to start") is the right hint. */
  const [everLive, setEverLive] = useState(false)
  const liveRef = useRef(false)
  const misses = useRef(0)
  const listenTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const startRef = useRef<() => void>(() => {})
  /** Sahayika says hello aloud once, the first time the mic is tapped. */
  const greeted = useRef(false)

  const setLive = useCallback((on: boolean) => {
    liveRef.current = on
    setLiveState(on)
    if (!on) clearTimeout(listenTimer.current)
  }, [])

  const listenSoon = useCallback(() => {
    clearTimeout(listenTimer.current)
    listenTimer.current = setTimeout(() => {
      if (liveRef.current) startRef.current()
    }, LISTEN_DELAY_MS)
  }, [])

  const onFinal = useCallback(
    (text: string) => {
      misses.current = 0
      say(text)
    },
    [say],
  )
  const onError = useCallback(
    (err: MicError) => {
      if (err === 'unsupported' || err === 'denied') {
        setTyping(true)
        setLive(false)
        return
      }
      if (!liveRef.current) return
      // One gentle nudge on silence, then pause instead of listening forever.
      if (err === 'no-speech' && misses.current < 1) {
        misses.current += 1
        speak(t.stillThere, lang, listenSoon)
        return
      }
      setLive(false)
    },
    [lang, listenSoon, setLive, t.stillThere],
  )
  const mic = useSpeechRecognition(lang, { onFinal, onError })
  const showTyping = typing || !mic.supported

  useEffect(() => {
    startRef.current = mic.start
  })
  useEffect(
    () => () => {
      liveRef.current = false
      clearTimeout(listenTimer.current)
    },
    [],
  )

  // Read each new reply aloud, then act on it: listen again, open the results, or stop.
  useEffect(() => {
    const last = messages[messages.length - 1]
    if (last?.from === 'bot' && last.id !== spokenId.current) {
      spokenId.current = last.id
      const reply = last.reply
      const text = reply?.repeat ? `${botText(last, lang)} ${previousBotText(messages, lang)}` : botText(last, lang)
      speak(
        text,
        lang,
        () => {
          if (reply?.show) {
            setLive(false)
            navigate({ name: 'results' })
          } else if (reply?.bye) {
            setLive(false)
          } else if (liveRef.current) {
            listenSoon()
          }
        },
        last.id,
      )
    }
    // Bring the newest reply to the top of the view, so what she is saying is what you see.
    const target = messages.length > 1 ? document.getElementById(`msg-${messages[messages.length - 1].id}`) : null
    if (target) target.scrollIntoView({ block: 'start', behavior: 'smooth' })
    else endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' })
  }, [messages, lang, listenSoon, setLive])

  /** One tap starts the conversation; while listening it pauses; while speaking it interrupts. */
  const onMic = () => {
    if (live && mic.listening) {
      setLive(false)
      mic.stop() // whatever was already said still gets answered
      return
    }
    misses.current = 0
    if (!mic.supported) return mic.start() // reports "unsupported", which opens typing
    setLive(true)
    setEverLive(true)
    // The very first tap: she greets you aloud, then listens. A conversation, not a form.
    if (!userSpoke && !greeted.current && !speakingNow) {
      greeted.current = true
      speak(greeting(lang), lang, listenSoon, 'greeting')
      return
    }
    mic.start()
  }

  const send = (e: FormEvent) => {
    e.preventDefault()
    if (!draft.trim()) return
    say(draft)
    setDraft('')
  }

  const userSpoke = messages.some((m) => m.from === 'user')
  const found = grouped.eligible.length + grouped.check.length
  const listed = [...grouped.eligible, ...grouped.check]
  const lastBot = lastBotId(messages)
  const errorText = mic.error
    ? { unsupported: t.micUnavailable, denied: t.micDenied, 'no-speech': t.noSpeech, other: t.micError }[mic.error]
    : null

  // One clear "whose turn is it" line above the mic, coloured by state.
  let status: ReactNode
  let statusTone: string
  if (mic.listening) {
    statusTone = 'bg-turmeric-soft text-ink ring-2 ring-turmeric'
    status = (
      <>
        <Waveform />
        <span className={mic.interim ? 'font-semibold' : ''}>{mic.interim || t.listening}</span>
      </>
    )
  } else if (live && speakingNow) {
    statusTone = 'bg-brand-soft text-brand'
    status = (
      <>
        <SpeakingBars />
        <span>{t.speakingHint}</span>
      </>
    )
  } else if (live) {
    // The brief gap between turns: the label under the mic already says "thinking".
    statusTone = 'text-muted'
    status = null
  } else {
    statusTone = errorText ? 'bg-amber-soft text-amber-ink' : 'text-muted'
    status = <span>{errorText ?? (everLive ? t.paused : t.handsFreeHint)}</span>
  }

  return (
    <>
      <div className="flex flex-1 flex-col gap-4 px-4 pb-6 pt-4">
        {/* First visit: Sahayika introduces herself in large type, not in a small bubble. */}
        {!userSpoke && (
          <section className="flex flex-col gap-3 pb-1 pt-2" aria-labelledby="hello">
            <div className="flex items-center gap-3">
              <LogoMark className="size-14 shrink-0" />
              <span className="text-lg font-semibold text-muted">{t.assistant}</span>
            </div>
            <h1 id="hello" className="text-[32px] font-bold leading-[1.15] text-ink">
              <Caption text={greetingParts(lang)[0]} active={activeFor('greeting')} />
            </h1>
            <p className="max-w-[34ch] text-xl leading-relaxed text-ink/85">
              <Caption text={greetingParts(lang)[1]} active={activeFor('greeting')} offset={speechChunks(greetingParts(lang)[0]).length} />
            </p>
          </section>
        )}

        <ol className="flex flex-col gap-3" aria-live="polite" aria-relevant="additions">
          {messages.map((m) => {
            if (m.from === 'bot' && m.reply === null && !userSpoke) return null
            if (m.from === 'user') {
              return (
                <li key={m.id} id={`msg-${m.id}`} className="scroll-mt-36 max-w-[85%] self-end rounded-3xl rounded-br-lg bg-brand px-4 py-3 text-white">
                  <span className="sr-only">{t.you}: </span>
                  {m.text}
                </li>
              )
            }
            // While Sahayika talks about a scheme, its card appears in the chat.
            const talk = m.reply?.scheme
            const card = talk?.part === 'summary' ? listed.find((x) => x.scheme.id === talk.id) : undefined
            return (
              <li key={m.id} id={`msg-${m.id}`} className="scroll-mt-36 flex max-w-[94%] flex-col gap-2 self-start">
                <div className="flex items-end gap-2">
                  <LogoMark className="mb-1 size-9 shrink-0" />
                  <div className="rounded-3xl rounded-bl-lg border border-line bg-white px-4 py-3">
                    <span className="sr-only">{t.assistant}: </span>
                    <Caption text={botText(m, lang)} active={activeFor(m.id)} />
                  </div>
                </div>
                {card && (
                  <div className="ml-11">
                    <SchemeList matches={[card]} />
                  </div>
                )}
                {m.id === lastBot && !live && !speakingNow && (
                  <button
                    type="button"
                    onClick={() => speak(botText(m, lang), lang)}
                    className="ml-9 flex min-h-11 items-center gap-1.5 self-start rounded-xl px-2 text-base font-semibold text-brand hover:bg-brand-soft"
                  >
                    <Volume2 aria-hidden="true" className="size-5" />
                    {t.listen}
                  </button>
                )}
              </li>
            )
          })}
        </ol>

        {!userSpoke && (
          <section aria-labelledby="examples-title">
            <h2 id="examples-title" className="mb-2 px-1 text-base font-semibold text-muted">
              {t.tryExamples}
            </h2>
            <ul className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
              {EXAMPLES[lang].map((ex, i) => (
                <li key={ex}>
                  <button
                    type="button"
                    onClick={() => say(ex)}
                    className="flex h-full w-full flex-col items-start gap-2 rounded-3xl border-2 border-line bg-white p-3.5 text-left transition-colors hover:border-brand/40 active:bg-paper"
                  >
                    <CategoryIcon category={PERSONA_ICONS[i]} />
                    <span className="text-lg font-bold leading-tight">{t.personas[i]}</span>
                    <span className="line-clamp-3 text-[15px] leading-snug text-muted">“{ex}”</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <ProfileChips />

        {convo.pending && (
          <Button variant="secondary" onClick={skip} className="self-start">
            {t.skip}
          </Button>
        )}

        {/* What you can say next. Tapping one does exactly what saying it does. */}
        {convo.tour && !convo.pending && (
          <section aria-labelledby="say-title">
            <h2 id="say-title" className="mb-2 px-1 text-base font-semibold text-muted">
              {t.sayThings}
            </h2>
            <ul className="flex flex-wrap gap-2">
              {t.voiceCommands.map((c) => (
                <li key={c}>
                  <button
                    type="button"
                    onClick={() => say(c)}
                    className="min-h-11 rounded-full border-2 border-line bg-white px-4 text-base font-semibold text-ink hover:border-brand/40"
                  >
                    “{c}”
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {found > 0 && !convo.pending && (
          <LinkButton href={href({ name: 'results' })} className="w-full">
            {t.seeSchemes(found)}
          </LinkButton>
        )}

        {userSpoke && (
          <Button
            variant="quiet"
            className="self-center"
            onClick={() => {
              setLive(false)
              mic.cancel()
              stopSpeaking()
              reset()
            }}
          >
            {t.startOver}
          </Button>
        )}
        <div ref={endRef} />
      </div>

      <TrustNote />

      {/* The mic dock: one bold element, everything else quiet. */}
      <div className="sticky bottom-0 z-10 border-t border-line bg-paper px-4 pb-[max(10px,env(safe-area-inset-bottom))] pt-1.5">
        {speakingNow && !live ? (
          <div className="flex justify-center">
            <Button variant="secondary" onClick={stopSpeaking} className="px-4 text-base">
              <VolumeX aria-hidden="true" className="size-5" />
              {t.stopSpeaking}
            </Button>
          </div>
        ) : (
          <p aria-live="polite" className="flex min-h-11 items-center justify-center">
            <span className={`inline-flex max-w-full items-center gap-2 rounded-full px-4 py-1.5 text-center text-base leading-6 ${statusTone}`}>
              {status}
            </span>
          </p>
        )}
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <a
            href={href({ name: 'call' })}
            className="flex min-h-14 flex-col items-center justify-center justify-self-start rounded-2xl px-3 text-sm font-semibold text-brand hover:bg-brand-soft"
          >
            <Phone aria-hidden="true" className="size-6" />
            {t.callMode}
          </a>

          <div className="flex flex-col items-center">
            {/* Rings sit behind the button: turmeric while listening, indigo while she speaks. */}
            <div className="relative grid place-items-center">
              {(mic.listening || (live && speakingNow)) && (
                <>
                  <span
                    aria-hidden="true"
                    className={`absolute inset-0 animate-mic-ring rounded-full ${mic.listening ? 'bg-turmeric' : 'bg-brand/35'}`}
                  />
                  <span
                    aria-hidden="true"
                    className={`absolute inset-0 animate-mic-ring rounded-full [animation-delay:0.9s] ${mic.listening ? 'bg-turmeric' : 'bg-brand/35'}`}
                  />
                </>
              )}
              <button
                type="button"
                onClick={onMic}
                aria-pressed={live}
                aria-label={live && mic.listening ? t.pause : `${t.speak} (${t.speakSub})`}
                className="relative grid size-[88px] place-items-center rounded-full bg-turmeric text-ink shadow-[0_5px_0_#a8740d] active:translate-y-0.5 active:shadow-[0_3px_0_#a8740d]"
              >
                {live && mic.listening ? (
                  <Pause aria-hidden="true" className="size-9 fill-ink" />
                ) : (
                  <Mic aria-hidden="true" className="size-10" strokeWidth={2.25} />
                )}
              </button>
            </div>
            {live ? (
              <span className="mt-3 text-lg font-bold leading-none">
                {mic.listening ? t.pause : speakingNow ? t.callSpeaking : t.callThinking}
              </span>
            ) : (
              <>
                <span className="mt-3 text-lg font-bold leading-none" lang="hi">
                  बोलिए
                </span>
                <span className="text-sm text-muted" lang="en">
                  Speak
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setTyping((v) => !v)}
            aria-expanded={showTyping}
            className="flex min-h-14 flex-col items-center justify-center justify-self-end rounded-2xl px-3 text-sm font-semibold text-brand hover:bg-brand-soft"
          >
            <Keyboard aria-hidden="true" className="size-6" />
            {showTyping ? t.hideKeyboard : t.typeInstead}
          </button>
        </div>

        {showTyping && (
          <form onSubmit={send} className="mt-2 flex gap-2">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={300}
              enterKeyHint="send"
              aria-label={t.typeInstead}
              placeholder={t.typePlaceholder}
              className="min-h-14 min-w-0 flex-1 rounded-2xl border-2 border-line bg-white px-4 text-lg placeholder:text-muted"
            />
            <Button type="submit" className="px-4">
              {t.send}
            </Button>
          </form>
        )}
      </div>
    </>
  )
}
