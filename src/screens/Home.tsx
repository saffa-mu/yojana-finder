/**
 * Talk screen: chat bubbles, example sentences, "what I understood" chips
 * and the large turmeric mic. Every reply is shown and read aloud.
 */
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Keyboard, Mic, Phone, Square, VolumeX } from 'lucide-react'
import { ProfileChips } from '../components/ProfileChips'
import { Button, LinkButton, TrustNote } from '../components/ui'
import type { Lang } from '../data/types'
import { EXAMPLES, greeting, renderReply } from '../i18n'
import { href } from '../router'
import { useStore, type Message } from '../state/store'
import { speak, stopSpeaking, useSpeaking, useSpeechRecognition, type MicError } from '../voice/speech'

type BotMessage = Extract<Message, { from: 'bot' }>

function lastBotId(messages: Message[]): string | null {
  for (let i = messages.length - 1; i >= 0; i--) if (messages[i].from === 'bot') return messages[i].id
  return null
}

const botText = (m: BotMessage, lang: Lang) => (m.reply ? renderReply(m.reply, lang) : greeting(lang))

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
              <li key={m.id} className="max-w-[92%] self-start rounded-3xl rounded-bl-lg border border-line bg-white px-4 py-3">
                <span className="sr-only">{t.assistant}: </span>
                {botText(m, lang)}
              </li>
            ),
          )}
        </ol>

        {!userSpoke && (
          <section aria-labelledby="examples-title">
            <h2 id="examples-title" className="mb-2 px-1 text-base font-semibold text-muted">
              {t.tryExamples}
            </h2>
            <ul className="flex flex-col gap-2">
              {EXAMPLES[lang].map((ex) => (
                <li key={ex}>
                  <button
                    type="button"
                    onClick={() => say(ex)}
                    className="flex min-h-14 w-full items-center rounded-2xl border-2 border-brand/15 bg-white px-4 py-3 text-left text-lg leading-snug hover:border-brand/45"
                  >
                    “{ex}”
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
          <p className="min-h-6 text-center text-base leading-6 text-muted" aria-live="polite">
            {mic.listening ? mic.interim || t.listening : errorText}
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
