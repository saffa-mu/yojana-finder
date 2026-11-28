/**
 * Rule-based understanding of one utterance in Hindi, Hinglish or English.
 *
 * Deliberately not an LLM: it runs offline, needs no API key, is fully
 * testable, and can never invent a fact the person did not say. Each
 * extractor reads the normalised text, and numeric matches are blanked out
 * once used so "72 saal" is never also read as an income.
 */
import type { Occupation, Profile, Relation } from '../data/types'
import * as L from './lexicon'
import { normalize, phraseRegex } from './text'

export interface ParseResult {
  /** Facts learned from this utterance only. */
  updates: Partial<Profile>
  /** The person said something like an Aadhaar number or an OTP. */
  privacyRisk: boolean
}

// ── Precompiled patterns ────────────────────────────────────────────────────

const toSet = (words: readonly string[]) => new Set(words.map((w) => normalize(w)))

const AGE_UNIT = '(?:saal|sal|years?|yrs?|varsh|baras|बरस|साल|वर्ष)'
const AGE_RE = new RegExp(
  `(?<=^|\\s)(\\d{1,3})\\s+${AGE_UNIT}(?:\\s+(?:old|ka|ki|ke|की|का|के))?(?!\\s+(?:se|से|from|ago|pehle|पहले|tak|तक))(?=\\s|$)`,
  'g',
)
const AGE_INTRO_RE =
  /(?<=^|\s)(?:i am|im|i m|age|aged|age is|my age is|umar|umr|umra|उम्र|आयु|उमर)\s+(?:is\s+|hai\s+|है\s+)?(\d{1,3})(?=\s|$)/g

const LAND_RE =
  /(?<=^|\s)(\d+(?:\.\d+)?)\s+(acres?|ekad|ekar|ekd|एकड|एकर|killa|kille|किल्ला|किल्ले|bigha|bighe|बीघा|बीघे|hectares?|हेक्टेयर)(?=\s|$)/g
/** Rough conversions; a bigha varies by state, so we only use it to know land is owned. */
const LAND_FACTOR: Record<string, number> = { bigha: 0.6, bighe: 0.6, 'बीघा': 0.6, 'बीघे': 0.6, hectare: 2.47, hectares: 2.47, 'हेक्टेयर': 2.47 }

const MONEY_RE =
  /(?<=^|\s)(₹\s+)?(\d+(?:\.\d+)?)(?:\s+(hazaar|hazar|hajar|हजार|thousand|k|lakh|lac|lakhs|लाख))?(?:\s+(rupees?|rupaye|rupaiye|₹|रुपये|रुपए|रुपया))?(?=\s|$)/g
const MULTIPLIER: Record<string, number> = {
  hazaar: 1e3, hazar: 1e3, hajar: 1e3, 'हजार': 1e3, thousand: 1e3, k: 1e3, lakh: 1e5, lac: 1e5, lakhs: 1e5, 'लाख': 1e5,
}
const INCOME_CUES = toSet(L.INCOME_CUES)
const MONTH_WORDS = toSet(L.MONTH_WORDS)
const YEAR_WORDS = toSet(L.YEAR_WORDS)
const NEG_AFTER = toSet(L.NEG_AFTER)
const NEG_BEFORE = toSet(L.NEG_BEFORE)

const ORIGIN_AFTER = toSet(['se', 'से', 'ka', 'ki', 'ke', 'का', 'की', 'के', 'wala', 'wali', 'वाला', 'वाली'])
const CURRENT_AFTER = toSet(['mein', 'me', 'main', 'mai', 'में', 'par', 'पर'])

const RE = {
  relations: L.RELATIONS.map((r) => ({ value: r.value, re: phraseRegex(r.say) })),
  occupations: L.OCCUPATIONS.map((o) => ({ value: o.value, re: phraseRegex(o.say) })),
  states: Object.entries(L.STATES).map(([state, s]) => ({ state, district: undefined as string | undefined, re: phraseRegex([state, ...s.say]) })),
  cities: L.CITIES.map((c) => ({ state: c.state, district: c.name, re: phraseRegex(c.say) })),
  female: phraseRegex(L.FEMALE_WORDS),
  male: phraseRegex(L.MALE_WORDS),
  femaleVerb: /(?<=^|\s)(?:रहती|करती|कमाती|वाली|चाहती|जाती|सकती|थी|की|rehti|rahti|karti|kamati|kamaati|wali|vaali|chahti|jaati|ki)\s+(?:हूं|hoon|hun|hu|hoo)(?=\s|$)/,
  maleVerb: /(?<=^|\s)(?:रहता|करता|कमाता|वाला|चाहता|जाता|सकता|था|का|rehta|rahta|karta|kamata|kamaata|wala|vaala|chahta|jaata|ka)\s+(?:हूं|hoon|hun|hu|hoo)(?=\s|$)/,
  pregnant: phraseRegex(L.PREGNANT_WORDS),
  first: phraseRegex(L.FIRST_CHILD_WORDS),
  second: phraseRegex(L.SECOND_CHILD_WORDS),
  third: phraseRegex(L.THIRD_CHILD_WORDS),
  widow: phraseRegex(L.WIDOW_WORDS),
  noIncome: phraseRegex(L.NO_INCOME_WORDS),
  landYes: phraseRegex(L.LAND_YES),
  landNo: phraseRegex(L.LAND_NO),
  tax: phraseRegex(L.TAX_WORDS),
  epf: phraseRegex(L.EPF_WORDS),
  ration: phraseRegex(L.RATION_WORDS),
  migrant: phraseRegex(L.MIGRANT_WORDS),
  secret: phraseRegex(L.SECRET_WORDS),
}

const FEMALE_RELATIONS: Relation[] = ['mother', 'grandmother', 'wife']

// ── Small helpers ───────────────────────────────────────────────────────────

/** Replace a matched span with a placeholder token so later extractors skip it. */
function blankOut(text: string, start: number, length: number): string {
  return `${text.slice(0, start)}¤${text.slice(start + length)}`
}

/** Tokens around a match, stopping at a clause boundary (","). */
function around(text: string, start: number, end: number, size = 4) {
  const before = text.slice(0, start).trim().split(' ').filter(Boolean)
  const after = text.slice(end).trim().split(' ').filter(Boolean)
  const cut = (arr: string[]) => {
    const i = arr.indexOf(',')
    return i === -1 ? arr : arr.slice(0, i)
  }
  return {
    before: cut(before.reverse()).slice(0, size),
    after: cut(after).slice(0, size),
  }
}

/** Find the first match and decide yes/no from nearby negation words. */
function polarity(text: string, re: RegExp): boolean | undefined {
  re.lastIndex = 0
  const m = re.exec(text)
  re.lastIndex = 0
  if (!m) return undefined
  const { before, after } = around(text, m.index, m.index + m[0].length, 3)
  if (after.some((t) => NEG_AFTER.has(t))) return false
  if (before.some((t) => NEG_BEFORE.has(t))) return false
  return true
}

function firstMatch(text: string, re: RegExp): RegExpExecArray | null {
  re.lastIndex = 0
  const m = re.exec(text)
  re.lastIndex = 0
  return m
}

/** Mask anything that looks like an ID, account number or OTP before it is stored or shown. */
export function redactSecrets(raw: string): string {
  return raw
    .replace(/\d(?:[\s-]?\d){8,}/g, '••••')
    .replace(/((?:otp|pin|cvv|password|ओटीपी|पिन|पासवर्ड)\D{0,12})\d{3,8}/giu, '$1••••')
}

function looksSecret(raw: string, text: string): boolean {
  const joined = raw.replace(/(\d)[\s-]+(?=\d)/g, '$1')
  return /\d{9,}/.test(joined) || firstMatch(text, RE.secret) !== null
}

// ── Extractors ─────────────────────────────────────────────────────────────

/** "My mother is 72": only trusted when the person is describing someone else. */
const IS_AGE_RE = /(?<=^|\s)(?:she is|he is|is)\s+(\d{1,3})(?=\s|$)/g

function extractAge(text: string, describingOther: boolean): { age?: number; text: string } {
  const patterns = describingOther ? [AGE_RE, AGE_INTRO_RE, IS_AGE_RE] : [AGE_RE, AGE_INTRO_RE]
  for (const re of patterns) {
    const m = firstMatch(text, re)
    if (!m) continue
    const age = Number(m[1])
    if (age >= 14 && age <= 120) return { age, text: blankOut(text, m.index, m[0].length) }
  }
  return { text }
}

function extractLand(text: string): { acres?: number; text: string } {
  const m = firstMatch(text, LAND_RE)
  if (!m) return { text }
  const acres = Math.round(Number(m[1]) * (LAND_FACTOR[m[2]] ?? 1) * 100) / 100
  return { acres, text: blankOut(text, m.index, m[0].length) }
}

function extractIncome(text: string): number | undefined {
  if (firstMatch(text, RE.noIncome)) return 0
  MONEY_RE.lastIndex = 0
  let m: RegExpExecArray | null
  while ((m = MONEY_RE.exec(text))) {
    const [whole, rupee, num, mult, rupeeWord] = m
    const { before, after } = around(text, m.index, m.index + whole.length, 5)
    const near = [...before, ...after]
    const cue = near.some((t) => INCOME_CUES.has(t) || MONTH_WORDS.has(t))
    if (!rupee && !mult && !rupeeWord && !cue) continue
    const amount = Number(num) * (mult ? MULTIPLIER[mult] : 1)
    if (!Number.isFinite(amount) || amount <= 0) continue
    let perYear: boolean
    if (near.some((t) => MONTH_WORDS.has(t))) perYear = false
    else if (near.some((t) => YEAR_WORDS.has(t))) perYear = true
    else perYear = mult !== undefined && MULTIPLIER[mult] >= 1e5
    MONEY_RE.lastIndex = 0
    return Math.round(perYear ? amount / 12 : amount)
  }
  MONEY_RE.lastIndex = 0
  return undefined
}

function extractOccupation(text: string): Occupation | undefined {
  return RE.occupations.find((o) => firstMatch(text, o.re))?.value
}

function extractRelation(text: string): Relation | undefined {
  return RE.relations.find((r) => firstMatch(text, r.re))?.value
}

interface PlaceHit {
  state: string
  district?: string
  kind: 'origin' | 'current' | 'plain'
  index: number
}

function extractPlaces(text: string): Pick<Profile, 'state' | 'homeState' | 'district' | 'migrant'> {
  const hits: PlaceHit[] = []
  for (const entry of [...RE.cities, ...RE.states]) {
    entry.re.lastIndex = 0
    let m: RegExpExecArray | null
    while ((m = entry.re.exec(text))) {
      const { before, after } = around(text, m.index, m.index + m[0].length, 1)
      const kind: PlaceHit['kind'] =
        ORIGIN_AFTER.has(after[0] ?? '') || before[0] === 'from'
          ? 'origin'
          : CURRENT_AFTER.has(after[0] ?? '') || before[0] === 'in' || before[0] === 'at'
            ? 'current'
            : 'plain'
      hits.push({ state: entry.state, district: entry.district, kind, index: m.index })
    }
    entry.re.lastIndex = 0
  }
  if (!hits.length) return {}
  hits.sort((a, b) => a.index - b.index)

  const origin = hits.find((h) => h.kind === 'origin')
  const current = [...hits].reverse().find((h) => h.kind === 'current')
  const plain = [...hits].reverse().find((h) => h.kind === 'plain')
  const where = current ?? plain ?? origin!
  const out: Pick<Profile, 'state' | 'homeState' | 'district' | 'migrant'> = { state: where.state }

  const district = hits.find((h) => h.district && h.state === where.state)?.district
  if (district) out.district = district
  if (origin && current) {
    out.homeState = origin.state
    out.migrant = origin.state !== current.state
  }
  return out
}

// ── Public API ─────────────────────────────────────────────────────────────

/** Understand one utterance. Pure function: same input, same output. */
export function parseUtterance(raw: string): ParseResult {
  let text = normalize(raw.slice(0, 500))
  const updates: Partial<Profile> = {}
  const privacyRisk = looksSecret(raw, text)

  const relation = extractRelation(text)
  if (relation) {
    updates.relation = relation
    updates.gender = FEMALE_RELATIONS.includes(relation) ? 'female' : 'male'
  }

  const age = extractAge(text, relation !== undefined && relation !== 'self')
  text = age.text
  if (age.age !== undefined) updates.age = age.age

  const land = extractLand(text)
  text = land.text
  if (land.acres !== undefined) {
    updates.landAcres = land.acres
    updates.ownsLand = land.acres > 0
  } else if (firstMatch(text, RE.landNo)) {
    updates.ownsLand = false
  } else if (firstMatch(text, RE.landYes)) {
    updates.ownsLand = true
  }

  const income = extractIncome(text)
  if (income !== undefined) updates.monthlyIncome = income

  const occupation = extractOccupation(text)
  if (occupation) updates.occupation = occupation

  Object.assign(updates, extractPlaces(text))
  if (firstMatch(text, RE.migrant)) updates.migrant = true

  if (firstMatch(text, RE.pregnant)) {
    updates.pregnant = true
    updates.gender = 'female'
    if (firstMatch(text, RE.third)) updates.childNumber = 3
    else if (firstMatch(text, RE.second)) updates.childNumber = 2
    else if (firstMatch(text, RE.first)) updates.childNumber = 1
  }

  if (firstMatch(text, RE.widow)) {
    updates.widow = true
    updates.gender = 'female'
  }

  if (!updates.gender && !relation) {
    if (firstMatch(text, RE.female) || RE.femaleVerb.test(text)) updates.gender = 'female'
    else if (firstMatch(text, RE.male) || RE.maleVerb.test(text)) updates.gender = 'male'
  }

  const tax = polarity(text, RE.tax)
  if (tax !== undefined) updates.incomeTaxPayer = tax
  const epf = polarity(text, RE.epf)
  if (epf !== undefined) updates.inEpfOrEsic = epf
  const ration = polarity(text, RE.ration)
  if (ration !== undefined) updates.hasRationCard = ration

  return { updates, privacyRisk }
}

/** Yes / no / skip / a number, for answers to follow-up questions. */
export function parseShortAnswer(raw: string): { yes?: boolean; skip?: boolean; number?: number } {
  const text = normalize(raw)
  const tokens = text.split(' ')
  const out: { yes?: boolean; skip?: boolean; number?: number } = {}
  if (firstMatch(text, phraseRegex(L.SKIP_WORDS))) out.skip = true
  else if (tokens.some((t) => toSet(L.NO_WORDS).has(t))) out.yes = false
  else if (firstMatch(text, phraseRegex(L.YES_WORDS))) out.yes = true
  const num = tokens.find((t) => /^\d+(\.\d+)?$/.test(t))
  if (num) {
    const i = tokens.indexOf(num)
    const mult = MULTIPLIER[tokens[i + 1] ?? '']
    out.number = Number(num) * (mult ?? 1)
  }
  return out
}
