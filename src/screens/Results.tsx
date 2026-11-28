/**
 * Results: a summary of money and covers, then "Likely eligible" (green)
 * and "Check one thing" (amber). Every row says why it matched or what is
 * still unknown. Schemes that do not match are listed with the reason.
 */
import { Volume2 } from 'lucide-react'
import { SchemeList } from '../components/SchemeRow'
import { Button, LinkButton, Section, TrustNote } from '../components/ui'
import { summarize } from '../engine/eligibility'
import { formatRupees } from '../engine/text'
import { forWhom, renderReply } from '../i18n'
import { href } from '../router'
import { useStore } from '../state/store'
import { speak } from '../voice/speech'

function Count({ n, tone }: { n: number; tone: 'leaf' | 'amber' }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-base font-semibold ${tone === 'leaf' ? 'text-leaf-ink' : 'text-amber-ink'}`}>
      <span aria-hidden="true" className={`size-2.5 rounded-full ${tone === 'leaf' ? 'bg-leaf' : 'bg-amber'}`} />
      {n}
    </span>
  )
}

export function Results() {
  const { state, t, grouped } = useStore()
  const { lang } = state
  const profile = state.convo.profile
  const hasProfile = Object.keys(profile).length > 0
  const { eligible, check, notEligible } = grouped
  const sum = summarize(eligible)
  const title = t.resultsTitle(forWhom(profile.relation, lang))

  if (!hasProfile) {
    return (
      <>
        <div className="px-4 pt-8">
          <h1 className="text-[28px] font-bold leading-tight">{t.emptyTitle}</h1>
          <p className="mt-2 text-lg text-muted">{t.emptyBody}</p>
          <LinkButton href={href({ name: 'home' })} className="mt-6 w-full">
            {t.goTalk}
          </LinkButton>
        </div>
        <TrustNote />
      </>
    )
  }

  // Only show numbers that mean something for this person; never "₹0 a year".
  const stats: Array<{ value: string; label: string }> = []
  if (sum.annualCash > 0) stats.push({ value: formatRupees(sum.annualCash, lang), label: t.yearlyCash })
  if (sum.oneTimeCash > 0) stats.push({ value: formatRupees(sum.oneTimeCash, lang), label: t.oneTimeCash })
  if (eligible.length > 0 && stats.length === 0) stats.push({ value: String(eligible.length), label: t.schemesCount(eligible.length) })
  if (sum.covers > 0) stats.push({ value: String(sum.covers), label: t.covers(sum.covers) })

  const readAloud = () =>
    speak(
      renderReply({ relation: profile.relation, results: { eligible: eligible.map((m) => m.scheme.id), check: check.map((m) => m.scheme.id) } }, lang),
      lang,
    )

  return (
    <>
      <div className="px-4 pb-8 pt-5">
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-[28px] font-bold leading-tight">{title}</h1>
          <Button variant="secondary" onClick={readAloud} className="shrink-0 px-4 text-base">
            <Volume2 aria-hidden="true" className="size-5" />
            {t.readAloud}
          </Button>
        </div>

        {stats.length > 0 && (
          <dl className="on-brand mt-4 grid grid-cols-2 gap-x-4 gap-y-5 rounded-3xl bg-brand p-5 text-white">
            {stats.map((s, i) => (
              <div
                key={s.label}
                className={`flex flex-col ${stats.length % 2 === 1 && i === stats.length - 1 && stats.length > 1 ? 'col-span-2' : ''}`}
              >
                <dt className="order-2 mt-1.5 text-base leading-snug text-white/85">{s.label}</dt>
                <dd className="order-1 text-[34px] font-bold leading-none text-turmeric">{s.value}</dd>
              </div>
            ))}
          </dl>
        )}

        {eligible.length > 0 && (
          <Section title={t.likelyEligible} aside={<Count n={eligible.length} tone="leaf" />}>
            <SchemeList matches={eligible} />
          </Section>
        )}

        {check.length > 0 && (
          <Section title={t.checkOne} aside={<Count n={check.length} tone="amber" />}>
            <SchemeList matches={check} />
          </Section>
        )}

        {eligible.length === 0 && check.length === 0 && (
          <div className="mt-6 rounded-2xl border border-line bg-white p-5">
            <p className="text-lg">{t.noMatchBody}</p>
            <LinkButton href={href({ name: 'home' })} className="mt-4 w-full">
              {t.goTalk}
            </LinkButton>
          </div>
        )}

        {notEligible.length > 0 && (
          <details className="group mt-6">
            <summary className="flex min-h-14 cursor-pointer items-center rounded-2xl px-1 text-lg font-semibold text-muted hover:text-ink">
              {t.notMatchTitle(notEligible.length)}
            </summary>
            <SchemeList matches={notEligible} />
          </details>
        )}
      </div>
      <TrustNote />
    </>
  )
}
