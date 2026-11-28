/**
 * Talk screen: chat with Sahayika, illustrated example stories, "what I
 * understood" chips and the large turmeric mic. Every reply is shown and
 * read aloud, and each one can be heard again.
 */
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Keyboard, Mic, Phone, Square, Volume2, VolumeX } from 'lucide-react'
import { LogoMark } from '../components/icons'
import { ProfileChips } from '../components/ProfileChips'
import { Button, CategoryIcon, LinkButton, TrustNote } from '../components/ui'
import type { Lang, SchemeCategory } from '../data/types'
import { EXAMPLES, greeting, renderReply } from '../i18n'
import { href } from '../router'
import { useStore, type Message } from '../state/store'
import { speak, stopSpeaking, useSpeaking, useSpeechRecognition, type MicError } from '../voice/speech'

type BotMessage = Extract<Message, { from: 'bot' }>

/** The picture on each example story card, in the same order as EXAMPLES. */
const PERSONA_ICONS: SchemeCategory[] = ['farming', 'health', 'work', 'mother']

function lastBotId(messages: Message[]): string | null {
  for (let i = messages.length - 1; i >= 0; i--) if (messages[i].from === 'bot') return messages[i].id
  return null
}

const botText = (m: BotMessage, lang: Lang) => (m.reply ? renderReply(m.reply, lang) : greeting(lang))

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

export function Home() {
  const { state, t, say, skip, reset, grouped } = useStore()
  const { lang, messages, convo } = state
  const speakingNow = useSpeaking()
  const [typing, setTyping] = useState(false)
  const [draft, setDraft] = useState('')
  const endRef = useRef<HTMLDivElement>(null)
  // Replies restored from an earlier visit are not read out again.
  const spokenId = useRef<string | null>(lastBotId(messages))

  const onFinal = useCallback((text: string) => void say(text), [say])
  const onError = useCallback((err: MicError) => {
    if (err === 'unsupported' || err === 'denied') setTyping(true)
  }, [])
  const mic = useSpeechRecognition(lang, { onFinal, onError })
  const showTyping = typing || !mic.supported

  // Read each new reply aloud and keep the newest message in view.
  useEffect(() => {
    const last = messages[messages.length - 1]
    if (last?.from === 'bot' && last.id !== spokenId.current) {
      spokenId.current = last.id
      speak(botText(last, lang), lang)
    }
    endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' })
  }, [messages, lang])

  const send = (e: FormEvent) => {
    e.preventDefault()
    if (!draft.trim()) return
    say(draft)
    setDraft('')
  }

  const userSpoke = messages.some((m) => m.from === 'user')
  const found = grouped.eligible.length + grouped.check.length
  const lastBot = lastBotId(messages)
  const errorText = mic.error
    ? { unsupported: t.micUnavailable, denied: t.micDenied, 'no-speech': t.noSpeech, other: t.micError }[mic.error]
    : null

  return (
    <>
      <div className="flex flex-1 flex-col gap-4 px-4 pb-6 pt-4">
        <ol className="flex flex-col gap-3" aria-live="polite" aria-relevant="additions">
          {messages.map((m) =>
            m.from === 'user' ? (
              <li key={m.id} className="max-w-[85%] self-end rounded-3xl rounded-br-lg bg-brand px-4 py-3 text-white">
                <span className="sr-only">{t.you}: </span>
                {m.text}
              </li>
            ) : (
              <li key={m.id} className="flex max-w-[94%] items-end gap-2 self-start">
                <LogoMark className="mb-1 size-9 shrink-0" />
                <div className="rounded-3xl rounded-bl-lg border border-line bg-white px-4 py-3">
                  <span className="sr-only">{t.assistant}: </span>
                  {botText(m, lang)}
                  {m.id === lastBot && (
                    <button
                      type="button"
                      onClick={() => speak(botText(m, lang), lang)}
                      className="-mb-1 -ml-2 mt-1 flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-base font-semibold text-brand hover:bg-brand-soft"
                    >
                      <Volume2 aria-hidden="true" className="size-5" />
                      {t.listen}
                    </button>
                  )}
                </div>
              </li>
            ),
          )}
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
        {speakingNow ? (
          <div className="flex justify-center">
            <Button variant="secondary" onClick={stopSpeaking} className="px-4 text-base">
              <VolumeX aria-hidden="true" className="size-5" />
              {t.stopSpeaking}
            </Button>
          </div>
        ) : (
          <p className="flex min-h-6 items-center justify-center gap-2 text-center text-base leading-6 text-muted" aria-live="polite">
            {mic.listening && <Waveform />}
            <span className={mic.listening && mic.interim ? 'font-semibold text-ink' : ''}>
              {mic.listening ? mic.interim || t.listening : errorText}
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
            <button
              type="button"
              onClick={mic.listening ? mic.stop : mic.start}
              aria-pressed={mic.listening}
              aria-label={mic.listening ? t.listening : `${t.speak} (${t.speakSub})`}
              className="relative grid size-[88px] place-items-center rounded-full bg-turmeric text-ink shadow-[0_5px_0_#a8740d] active:translate-y-0.5 active:shadow-[0_3px_0_#a8740d]"
            >
              {mic.listening && (
                <>
                  <span aria-hidden="true" className="absolute inset-0 animate-mic-ring rounded-full bg-turmeric" />
                  <span aria-hidden="true" className="absolute inset-0 animate-mic-ring rounded-full bg-turmeric [animation-delay:0.9s]" />
                </>
              )}
              {mic.listening ? (
                <Square aria-hidden="true" className="relative size-8 fill-ink" />
              ) : (
                <Mic aria-hidden="true" className="relative size-10" strokeWidth={2.25} />
              )}
            </button>
            <span className="mt-3 text-lg font-bold leading-none" lang="hi">
              बोलिए
            </span>
            <span className="text-sm text-muted" lang="en">
              Speak
            </span>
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
