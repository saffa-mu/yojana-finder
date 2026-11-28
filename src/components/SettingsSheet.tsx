/**
 * Voice and privacy settings: pick the reading voice (a natural female voice
 * is chosen by default), slow it down for elders, hear a sample, and delete
 * everything stored on this device.
 */
import { useEffect, useRef } from 'react'
import { Play, Trash2 } from 'lucide-react'
import { useStore } from '../state/store'
import { speak, stopSpeaking, useVoices } from '../voice/speech'
import { Button } from './ui'

export function SettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, t, setVoice, clearAll, notify } = useStore()
  const { lang, voice } = state
  const voices = useVoices(lang)
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) {
      if (typeof d.showModal === 'function') d.showModal()
      else d.setAttribute('open', '')
    }
    if (!open && d.open) d.close?.()
  }, [open])

  const chosen = voice.voice[lang] ?? ''

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="settings-title"
      className="m-auto w-[min(440px,calc(100vw-24px))] rounded-3xl border-0 bg-white p-0 text-ink shadow-xl"
    >
      {open && (
        <div className="p-5">
          <h2 id="settings-title" className="text-xl font-bold">
            {t.settingsTitle}
          </h2>

          <label htmlFor="voice-select" className="mt-4 block text-base font-semibold">
            {t.voiceLabel}
          </label>
          {voices.length ? (
            <select
              id="voice-select"
              value={chosen}
              onChange={(e) => setVoice({ ...voice, voice: { ...voice.voice, [lang]: e.target.value || undefined } })}
              className="mt-1 min-h-14 w-full rounded-2xl border-2 border-line bg-white px-4 text-lg"
            >
              <option value="">
                {t.voiceAuto} ({voices[0].name.replace(/^Microsoft |^Google /, '').replace(/ Online.*| - .*/, '')})
              </option>
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name}
                </option>
              ))}
            </select>
          ) : (
            <p className="mt-1 text-base text-muted">{t.noVoices}</p>
          )}

          <fieldset className="mt-4">
            <legend className="text-base font-semibold">{t.speedLabel}</legend>
            <div className="mt-1 grid grid-cols-2 gap-2">
              {(['slow', 'normal'] as const).map((r) => (
                <Button
                  key={r}
                  variant={voice.rate === r ? 'primary' : 'secondary'}
                  aria-pressed={voice.rate === r}
                  onClick={() => setVoice({ ...voice, rate: r })}
                  className="text-base"
                >
                  {r === 'slow' ? t.speedSlow : t.speedNormal}
                </Button>
              ))}
            </div>
          </fieldset>

          <Button variant="secondary" onClick={() => speak(t.voiceSample, lang)} className="mt-3 w-full text-base">
            <Play aria-hidden="true" className="size-5" />
            {t.playSample}
          </Button>

          <div className="mt-6 border-t border-line pt-4">
            <h3 className="text-base font-semibold">{t.privacyTitle}</h3>
            <p className="text-base text-muted">{t.privacyBody}</p>
            <Button
              variant="secondary"
              onClick={() => {
                stopSpeaking()
                clearAll()
                notify(t.deleted)
                onClose()
              }}
              className="mt-2 w-full text-base"
            >
              <Trash2 aria-hidden="true" className="size-5" />
              {t.deleteData}
            </Button>
          </div>

          <Button variant="quiet" onClick={onClose} className="mt-3 w-full">
            {t.close}
          </Button>
        </div>
      )}
    </dialog>
  )
}

/** Brief confirmation ("Saved") announced politely to screen readers. */
export function Toast() {
  const { toast } = useStore()
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-36 z-40 flex justify-center px-4 lg:absolute">
      {toast && (
        <p key={toast.id} className="rounded-full bg-ink px-5 py-3 text-base font-semibold text-white shadow-lg motion-safe:animate-[toast-in_.2s_ease-out]">
          {toast.text}
        </p>
      )}
    </div>
  )
}
