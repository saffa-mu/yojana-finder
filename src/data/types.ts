/**
 * Shared domain types. The scheme catalogue (schemes.json) is plain data:
 * every rule is declarative so eligibility can be explained word for word
 * and nothing about a scheme is ever generated at runtime.
 */

export type Lang = 'hi' | 'en'

/** A string available in both UI languages. */
export interface Bilingual {
  en: string
  hi: string
}

export type Occupation =
  | 'farmer'
  | 'construction'
  | 'unorganised'
  | 'salaried'
  | 'student'
  | 'homemaker'
  | 'retired'

export type Gender = 'female' | 'male'

/** Who the person is describing: themselves or a family member. */
export type Relation = 'self' | 'mother' | 'father' | 'wife' | 'husband' | 'grandmother' | 'grandfather'

/** Everything we may learn from speech. Every field is optional: unknown is a real state. */
export interface Profile {
  relation?: Relation
  /** State the person lives in now (canonical English name, e.g. "Haryana"). */
  state?: string
  /** State the person comes from, when it differs from where they live. */
  homeState?: string
  district?: string
  occupation?: Occupation
  age?: number
  gender?: Gender
  landAcres?: number
  ownsLand?: boolean
  monthlyIncome?: number
  pregnant?: boolean
  childNumber?: number
  widow?: boolean
  incomeTaxPayer?: boolean
  inEpfOrEsic?: boolean
  hasRationCard?: boolean
  migrant?: boolean
}

export type ProfileField = keyof Profile

/**
 * key:       must be known and true for the scheme to be shown at all
 *            (no point showing a maternity scheme to someone we know nothing about).
 * required:  must be true; if unknown the scheme shows as "check one thing".
 * exclusion: if known and true the person is excluded; if unknown it becomes a note.
 */
export type RuleRole = 'key' | 'required' | 'exclusion'

export type RuleOp = 'eq' | 'in' | 'gte' | 'lte' | 'between'

export interface Rule {
  field: ProfileField
  op: RuleOp
  value: string | number | boolean | Array<string | number>
  role: RuleRole
  /** Show an income limit per year instead of per month. */
  display?: 'year'
  /** Override the generated eligibility text when the rule needs nuance. */
  label?: Bilingual
}

export type SchemeCategory =
  | 'farming'
  | 'crop'
  | 'loan'
  | 'health'
  | 'pension'
  | 'work'
  | 'insurance'
  | 'mother'
  | 'food'

export type Money =
  | { kind: 'annual'; amount: number }
  | { kind: 'oneTime'; amount: number }
  | { kind: 'cover'; amount: number }
  | { kind: 'pension'; amount: number }
  | { kind: 'loan'; amount: number }

export interface Scheme {
  id: string
  category: SchemeCategory
  shortName: Bilingual
  title: Bilingual
  /** The benefit in two or three words, shown as a badge ("₹6,000 / year"). */
  highlight: Bilingual
  officialName: string
  benefit: Bilingual
  money: Money | null
  rules: Rule[]
  documents: Bilingual[]
  apply: {
    url: string
    online: Bilingual
    offline: Bilingual
  }
}

export type RuleOutcome = 'pass' | 'fail' | 'unknown'

export interface RuleResult {
  rule: Rule
  outcome: RuleOutcome
}

export type MatchStatus = 'eligible' | 'check' | 'notEligible' | 'hidden'

export interface SchemeMatch {
  scheme: Scheme
  status: MatchStatus
  results: RuleResult[]
}
