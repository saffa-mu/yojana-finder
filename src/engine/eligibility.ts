/**
 * Eligibility engine: applies the declarative rules from schemes.json to a
 * profile. Every outcome can be traced back to one rule, which is what lets
 * the UI say exactly *why* a scheme matched or what is still unknown.
 */
import rawSchemes from '../data/schemes.json'
import type { Profile, Rule, RuleOutcome, RuleResult, Scheme, SchemeMatch } from '../data/types'

/** Official links may only point at government portals. Checked at start-up and in tests. */
export function isOfficialUrl(url: string): boolean {
  try {
    const u = new URL(url)
    return u.protocol === 'https:' && (u.hostname.endsWith('.gov.in') || u.hostname === 'maandhan.in')
  } catch {
    return false
  }
}

function assertSchemes(list: unknown): Scheme[] {
  if (!Array.isArray(list)) throw new Error('schemes.json must be an array')
  const ids = new Set<string>()
  for (const s of list as Scheme[]) {
    if (!s.id || ids.has(s.id)) throw new Error(`Duplicate or missing scheme id: ${s.id}`)
    ids.add(s.id)
    if (!isOfficialUrl(s.apply.url)) throw new Error(`Scheme ${s.id} links to a non-government site`)
    if (!s.rules.length) throw new Error(`Scheme ${s.id} has no rules`)
  }
  return list as Scheme[]
}

export const SCHEMES: readonly Scheme[] = assertSchemes(rawSchemes)

export function getScheme(id: string): Scheme | undefined {
  return SCHEMES.find((s) => s.id === id)
}

/** Does the profile satisfy the rule's test? `unknown` when the field was never said. */
function testRule(rule: Rule, profile: Profile): RuleOutcome {
  const v = profile[rule.field]
  if (v === undefined || v === null) return 'unknown'
  let ok: boolean
  switch (rule.op) {
    case 'eq':
      ok = v === rule.value
      break
    case 'in':
      ok = Array.isArray(rule.value) && (rule.value as Array<string | number>).includes(v as string | number)
      break
    case 'gte':
      ok = typeof v === 'number' && v >= (rule.value as number)
      break
    case 'lte':
      ok = typeof v === 'number' && v <= (rule.value as number)
      break
    case 'between': {
      const [min, max] = rule.value as number[]
      ok = typeof v === 'number' && v >= min && v <= max
      break
    }
  }
  return ok ? 'pass' : 'fail'
}

/** An exclusion rule describes the disqualifying fact, so its outcome is inverted. */
function evaluateRule(rule: Rule, profile: Profile): RuleOutcome {
  const raw = testRule(rule, profile)
  if (rule.role !== 'exclusion' || raw === 'unknown') return raw
  return raw === 'pass' ? 'fail' : 'pass'
}

export function evaluateScheme(scheme: Scheme, profile: Profile): SchemeMatch {
  const results: RuleResult[] = scheme.rules.map((rule) => ({ rule, outcome: evaluateRule(rule, profile) }))
  const keyMissing = results.some((r) => r.rule.role === 'key' && r.outcome !== 'pass')
  const failed = results.some((r) => r.rule.role !== 'key' && r.outcome === 'fail')
  const unknown = results.some((r) => r.rule.role === 'required' && r.outcome === 'unknown')

  const status = keyMissing ? 'hidden' : failed ? 'notEligible' : unknown ? 'check' : 'eligible'
  return { scheme, status, results }
}

export function evaluateAll(profile: Profile): SchemeMatch[] {
  return SCHEMES.map((s) => evaluateScheme(s, profile))
}

export interface GroupedMatches {
  eligible: SchemeMatch[]
  check: SchemeMatch[]
  notEligible: SchemeMatch[]
}

export function groupMatches(matches: SchemeMatch[]): GroupedMatches {
  return {
    eligible: matches.filter((m) => m.status === 'eligible'),
    check: matches.filter((m) => m.status === 'check'),
    notEligible: matches.filter((m) => m.status === 'notEligible'),
  }
}

/** The required rules we still need an answer for. */
export function unknownRules(match: SchemeMatch): Rule[] {
  return match.results.filter((r) => r.rule.role === 'required' && r.outcome === 'unknown').map((r) => r.rule)
}

/** The rule that ruled a scheme out, for the "doesn't match" explanation. */
export function failedRule(match: SchemeMatch): Rule | undefined {
  return match.results.find((r) => r.rule.role !== 'key' && r.outcome === 'fail')?.rule
}

/** Health, life, accident and crop insurance all count as a "cover". */
const COVER_CATEGORIES = new Set(['insurance', 'health', 'crop'])

export interface BenefitSummary {
  /** Cash paid every year (PM-KISAN, pensions paid now). */
  annualCash: number
  /** One-time payments (maternity benefit). */
  oneTimeCash: number
  /** Number of insurance / health covers. */
  covers: number
}

export function summarize(eligible: SchemeMatch[]): BenefitSummary {
  const out: BenefitSummary = { annualCash: 0, oneTimeCash: 0, covers: 0 }
  for (const { scheme } of eligible) {
    if (COVER_CATEGORIES.has(scheme.category)) out.covers += 1
    const money = scheme.money
    if (money?.kind === 'annual') out.annualCash += money.amount
    else if (money?.kind === 'oneTime') out.oneTimeCash += money.amount
  }
  return out
}
