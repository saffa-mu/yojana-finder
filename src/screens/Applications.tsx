/**
 * My applications: a demo tracker kept in this browser. People add a
 * reference number and move each application along
 * Applied → Verification → Approved → Paid. Saved schemes are listed below.
 */
import { Info } from 'lucide-react'
import { SchemeList } from '../components/SchemeRow'
import { Button, LinkButton, Section, TrustNote } from '../components/ui'
import { evaluateScheme, getScheme } from '../engine/eligibility'
import { href } from '../router'
import { useStore, type Application } from '../state/store'

function Timeline({ step }: { step: number }) {
  const { t } = useStore()
  return (
    <ol className="mt-4 grid grid-cols-4 gap-1" aria-label={t.steps.join(', ')}>
      {t.steps.map((label, i) => {
        const done = i <= step
        return (
          <li key={label} className="flex flex-col items-center text-center" aria-current={i === step ? 'step' : undefined}>
            <span className="flex w-full items-center">
              <span className={`h-0.5 flex-1 ${i === 0 ? 'opacity-0' : done ? 'bg-leaf' : 'bg-line'}`} />
              <span
                className={`grid size-7 place-items-center rounded-full border-2 text-sm font-bold ${
                  done ? 'border-leaf bg-leaf text-white' : 'border-line bg-white text-muted'
                }`}
              >
                {i + 1}
              </span>
              <span className={`h-0.5 flex-1 ${i === 3 ? 'opacity-0' : i < step ? 'bg-leaf' : 'bg-line'}`} />
            </span>
            <span className={`mt-1 text-sm leading-tight ${i === step ? 'font-semibold text-ink' : 'text-muted'}`}>{label}</span>
          </li>
        )
      })}
    </ol>
  )
}

function ApplicationCard({ app }: { app: Application }) {
  const { state, t, setRef, advance, removeApp } = useStore()
  const scheme = getScheme(app.schemeId)
  if (!scheme) return null
  const date = new Date(app.appliedAt).toLocaleDateString(state.lang === 'hi' ? 'hi-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
  const inputId = `ref-${app.schemeId}`

  return (
    <li className="rounded-2xl border border-line bg-white p-4">
      <a href={href({ name: 'scheme', id: scheme.id })} className="text-lg font-semibold leading-snug text-brand underline-offset-4 hover:underline">
        {scheme.title[state.lang]}
      </a>
      <p className="text-sm text-muted">{scheme.officialName}</p>
      <p className="mt-1 text-base text-muted">{t.appliedOn(date)}</p>

      <label htmlFor={inputId} className="mt-3 block text-base font-semibold">
        {t.refLabel}
      </label>
      <input
        id={inputId}
        value={app.ref}
        onChange={(e) => setRef(app.schemeId, e.target.value)}
        maxLength={30}
        autoComplete="off"
        spellCheck={false}
        placeholder={t.refHint}
        className="mt-1 min-h-14 w-full rounded-2xl border-2 border-line px-4 text-lg uppercase placeholder:normal-case placeholder:text-muted"
      />

      <Timeline step={app.step} />

      <div className="mt-4 flex flex-wrap gap-2">
        {app.step < 3 ? (
          <Button onClick={() => advance(app.schemeId)} className="flex-1 text-base">
            {t.nextStep(t.steps[app.step + 1])}
          </Button>
        ) : (
          <p className="flex min-h-14 flex-1 items-center font-semibold text-leaf-ink">{t.done}</p>
        )}
        <Button variant="quiet" onClick={() => removeApp(app.schemeId)} className="text-base">
          {t.remove}
        </Button>
      </div>
    </li>
  )
}

export function Applications() {
  const { state, t } = useStore()
  const saved = state.saved
    .map((id) => getScheme(id))
    .filter((s) => s !== undefined)
    .map((s) => evaluateScheme(s, state.convo.profile))

  return (
    <>
      <div className="px-4 pb-8 pt-5">
        <h1 className="text-[28px] font-bold leading-tight">{t.appsTitle}</h1>
        <p className="mt-3 flex gap-2 rounded-2xl bg-amber-soft p-3 text-base text-amber-ink">
          <Info aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          {t.demoNote}
        </p>

        {state.applications.length ? (
          <ul className="mt-4 flex flex-col gap-3">
            {state.applications.map((a) => (
              <ApplicationCard key={a.schemeId} app={a} />
            ))}
          </ul>
        ) : (
          <div className="mt-4 rounded-2xl border border-dashed border-line bg-white p-5">
            <p className="text-lg">{t.emptyApps}</p>
            <LinkButton href={href({ name: 'results' })} variant="secondary" className="mt-4 w-full">
              {t.tabSchemes}
            </LinkButton>
          </div>
        )}

        {saved.length > 0 && (
          <Section title={t.savedTitle}>
            <SchemeList matches={saved} />
          </Section>
        )}
      </div>
      <TrustNote />
    </>
  )
}
