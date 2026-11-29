/**
 * Call mode: a hands-free loop that simulates the phone-call channel.
 * Speak → listen → understand → speak again, until the person says "bye"
 * or taps End call. Uses exactly the same conversation engine as chat.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, Mic, Phone, PhoneOff } from 'lucide-react'
import { LogoMark } from '../components/icons'
import { greeting, questionText, renderReply } from '../i18n'
import { redactSecrets } from '../engine/parser'
import { href, navigate } from '../router'
import { useStore } from '../state/store'
import { speak, stopSpeaking, useSpeechRecognition, type MicError } from '../voice/speech'

type Phase = 'idle' | 'speaking' | 'listening' | 'thinking' | 'paused' | 'ended'

export function Call() {
  const { state, t, say, grouped } = useStore()
  // The latest values, read from the speech callbacks.
  const lastTextRef = useRef('')
  const { lang } = state
  const [phase, setPhase] = useState<Phase>('idle')
  const [lastText, setLastText] = useState('')
  const [heard, setHeard] = useState('')
  const active = useRef(false)
  const misses = useRef(0)
  const listenRef = useRef<() => void>(() => {})

  /** Say something, then either listen again or end the call. */
  const talk = useCallback(
    (text: string, then: 'listen' | 'end' | 'results') => {
      lastTextRef.current = text
      setLastText(text)
      setPhase('speaking')
      speak(text, lang, () => {
        if (!active.current) return
        if (then !== 'listen') {
          active.current = false
          setPhase('ended')
          if (then === 'results') navigate({ name: 'results' })
        } else {
          listenRef.current()
        }
      })
    },
    [lang],
  )

  const onFinal = useCallback(
    (text: string) => {
      if (!active.current) return
      misses.current = 0
      setHeard(redactSecrets(text))
      setPhase('thinking')
      // Same engine as the chat: "bas" ends the call, "phir se bolo" repeats, "dikhao" opens the list.
      const reply = say(text)
      const spoken = renderReply(reply, lang)
      if (reply.bye) return talk(spoken, 'end')
      if (reply.show) return talk(spoken, 'results')
      talk(reply.repeat ? `${spoken} ${lastTextRef.current}` : spoken, 'listen')
    },
    [lang, say, talk],
  )

  const onError = useCallback(
    (err: MicError) => {
      if (!active.current) return
      if (err === 'no-speech' && misses.current < 1) {
        misses.current += 1
        return talk(t.noSpeech, 'listen')
      }
      setPhase('paused')
    },
    [t.noSpeech, talk],
  )

  const mic = useSpeechRecognition(lang, { onFinal, onError })

  useEffect(() => {
    listenRef.current = () => {
      setPhase('listening')
      mic.start()
    }
  })

  // Leaving the screen ends the call cleanly.
  useEffect(
    () => () => {
      active.current = false
      stopSpeaking()
    },
    [],
  )

  const startCall = () => {
    active.current = true
    misses.current = 0
    setHeard('')
    const { pending, profile } = state.convo
    talk(pending ? questionText(pending, profile.relation, lang) : greeting(lang), 'listen')
  }

  const endCall = () => {
    active.current = false
    mic.cancel()
    stopSpeaking()
    setPhase('ended')
  }

  const resume = () => {
    active.current = true
    misses.current = 0
    listenRef.current()
  }

  const inCall = phase === 'speaking' || phase === 'listening' || phase === 'thinking' || phase === 'paused'
  const statusText = {
    idle: t.callIntro,
    speaking: t.callSpeaking,
    listening: t.callListening,
    thinking: t.callThinking,
    paused: t.callPaused,
    ended: t.callEnded,
  }[phase]
  const found = grouped.eligible.length + grouped.check.length

  return (
    <div className="on-brand flex min-h-dvh flex-1 flex-col bg-brand lg:min-h-0 px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-3 text-white">
      <a
        href={href({ name: 'home' })}
        onClick={endCall}
        className="-ml-2 inline-flex min-h-14 items-center gap-1.5 self-start rounded-xl px-2 text-base font-semibold text-white/90"
      >
        <ArrowLeft aria-hidden="true" className="size-5" />
        {t.backHome}
      </a>

      <h1 className="mt-2 text-[28px] font-bold">{t.callTitle}</h1>

      <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
        <div className="relative grid size-48 place-items-center">
          {(phase === 'listening' || phase === 'speaking') && (
            <>
              <span
                aria-hidden="true"
                className={`absolute inset-6 animate-mic-ring rounded-full ${phase === 'listening' ? 'bg-turmeric' : 'bg-white/40'}`}
              />
              <span
                aria-hidden="true"
                className={`absolute inset-6 animate-mic-ring rounded-full [animation-delay:0.9s] ${phase === 'listening' ? 'bg-turmeric' : 'bg-white/40'}`}
              />
            </>
          )}
          <button
            type="button"
            onClick={phase === 'paused' ? resume : undefined}
            disabled={phase !== 'paused'}
            aria-label={phase === 'paused' ? t.callPaused : statusText}
            className="relative grid size-36 place-items-center rounded-full bg-white/10 disabled:cursor-default"
          >
            {phase === 'paused' ? (
              <span className="grid size-28 place-items-center rounded-full bg-turmeric text-ink">
                <Mic aria-hidden="true" className="size-12" />
              </span>
            ) : (
              <LogoMark className="size-28" />
            )}
          </button>
        </div>
        <p className="mt-4 text-lg font-bold">{t.assistant}</p>

        <p className="mt-1 text-xl font-semibold text-white/90" aria-live="polite">
          {statusText}
        </p>
        {phase === 'listening' && mic.interim && <p className="mt-2 text-lg text-white/85">“{mic.interim}”</p>}

        {lastText && inCall && (
          <p className="mt-6 max-w-sm rounded-2xl bg-white/10 p-4 text-left text-lg leading-relaxed">{lastText}</p>
        )}
        {heard && inCall && (
          <p className="mt-3 max-w-sm text-base text-white/80">
            {t.youSaid}: “{heard}”
          </p>
        )}
        {!mic.supported && <p className="mt-6 max-w-sm rounded-2xl bg-white/10 p-4 text-lg">{t.callUnsupported}</p>}
      </div>

      <div className="flex flex-col gap-3">
        {found > 0 && !inCall && (
          <a href={href({ name: 'results' })} className="flex min-h-14 items-center justify-center rounded-2xl border-2 border-white/40 text-lg font-semibold">
            {t.seeSchemes(found)}
          </a>
        )}
        {inCall ? (
          <button
            type="button"
            onClick={endCall}
            className="flex min-h-16 items-center justify-center gap-2 rounded-2xl bg-white text-lg font-bold text-ink"
          >
            <PhoneOff aria-hidden="true" className="size-6" />
            {t.endCall}
          </button>
        ) : (
          <button
            type="button"
            onClick={startCall}
            disabled={!mic.supported}
            className="flex min-h-16 items-center justify-center gap-2 rounded-2xl bg-turmeric text-lg font-bold text-ink disabled:opacity-50"
          >
            <Phone aria-hidden="true" className="size-6" />
            {t.startCall}
          </button>
        )}
      </div>
    </div>
  )
}
