import type { ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import type { SchemeMatch } from '../data/types'
import { failedRule, unknownRules } from '../engine/eligibility'
import { ruleFailure, ruleLabel, ruleReason } from '../i18n'
import { href } from '../router'
import { useStore } from '../state/store'
import { BenefitBadge, CategoryIcon } from './ui'

const RULE_COLOR = { eligible: 'bg-leaf', check: 'bg-amber', notEligible: 'bg-line', hidden: 'bg-line' } as const

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** One scheme in a results list: plain title, official name, benefit and the reason. */
export function SchemeRow({ match }: { match: SchemeMatch }) {
  const { state, t } = useStore()
  const { lang } = state
  const { scheme, status } = match
  const profile = state.convo.profile

  let detail: ReactNode = null
  if (status === 'eligible') {
    const reasons = match.results
      .filter((r) => r.outcome === 'pass' && r.rule.role !== 'exclusion')
      .map((r) => ruleReason(r.rule, profile, lang))
    detail = reasons.length ? (
      <p className="mt-1.5 text-base text-ink">
        <span className="font-semibold text-leaf-ink">{t.why}: </span>
        {lang === 'en' ? capitalise(reasons.join(', ')) : reasons.join(', ')}
      </p>
    ) : null
  } else if (status === 'check') {
    detail = (
      <p className="mt-1.5 text-base text-amber-ink">
        <span className="font-semibold">{t.check}: </span>
        {unknownRules(match).map((r) => ruleLabel(r, lang)).join(', ')}
      </p>
    )
  } else if (status === 'notEligible') {
    const rule = failedRule(match)
    detail = rule ? <p className="mt-1.5 text-base text-muted">{ruleFailure(rule, lang)}</p> : null
  }

  return (
    <li>
      <a
        href={href({ name: 'scheme', id: scheme.id })}
        className="relative flex min-h-14 items-start gap-3 py-4 pl-5 pr-3 hover:bg-paper"
      >
        <span aria-hidden="true" className={`absolute inset-y-3 left-0 w-1.5 rounded-r-full ${RULE_COLOR[status]}`} />
        <CategoryIcon category={scheme.category} />
        <span className="min-w-0 flex-1">
          <span className="block text-lg font-semibold leading-snug">{scheme.title[lang]}</span>
          <span className="mt-1.5 block">
            <BenefitBadge category={scheme.category} text={scheme.highlight[lang]} />
          </span>
          <span className="mt-1.5 block text-sm leading-snug text-muted">{scheme.officialName}</span>
          {detail}
        </span>
        <ChevronRight aria-hidden="true" className="mt-2.5 size-5 shrink-0 text-muted" />
      </a>
    </li>
  )
}

/** A white panel holding rows separated by hairlines. */
export function SchemeList({ matches }: { matches: SchemeMatch[] }) {
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
      {matches.map((m) => (
        <SchemeRow key={m.scheme.id} match={m} />
      ))}
    </ul>
  )
}
