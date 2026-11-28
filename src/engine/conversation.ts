/**
 * The conversation loop: one utterance in, one structured reply out.
 *
 * Replies are data (what was learned, which question to ask, which schemes
 * matched), not sentences. The UI renders them in the current language, so
 * switching हिंदी ⇄ English re-renders the whole chat and no text is ever
 * generated from outside the seeded catalogue.
 */
import type { Profile, Relation } from '../data/types'
import { evaluateAll, groupMatches, unknownRules } from './eligibility'
import { parseShortAnswer, parseUtterance } from './parser'

/** Fields we are allowed to ask about. Ration card etc. stay as "check one thing". */
export type AskField = 'age' | 'ownsLand' | 'monthlyIncome'
const ASK_ORDER: AskField[] = ['age', 'ownsLand', 'monthlyIncome']
export const MAX_FOLLOW_UPS = 3

export interface ConvoState {
  profile: Profile
  /** Questions already asked for this person (never asked twice). */
  asked: AskField[]
  /** The question we are waiting on, if any. */
  pending: AskField | null
  /** We already re-asked the pending question once. */
  retried: boolean
}

export const INITIAL_CONVO: ConvoState = { profile: {}, asked: [], pending: null, retried: false }

export interface BotReply {
  privacy?: boolean
  /** The person started describing someone else, so we started a fresh profile. */
  newPerson?: boolean
  learned?: Partial<Profile>
  notUnderstood?: boolean
  didntCatch?: boolean
  question?: AskField
  results?: { eligible: string[]; check: string[] }
  relation?: Relation
}

export interface Turn {
  state: ConvoState
  reply: BotReply
}

const isEmpty = (o: object) => Object.keys(o).length === 0

function definedOnly<T extends object>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>
}

/** Merge new facts. Describing a different family member starts a fresh profile. */
export function mergeProfile(prev: Profile, updates: Partial<Profile>): { profile: Profile; newPerson: boolean } {
  const newPerson =
    updates.relation !== undefined && (prev.relation ?? 'self') !== updates.relation && !isEmpty(prev)
  const next: Profile = { ...(newPerson ? {} : prev), ...definedOnly(updates) }

  // Keep derived facts consistent with what was said.
  if (next.landAcres !== undefined) next.ownsLand = next.landAcres > 0
  if (next.homeState && next.state) next.migrant = next.homeState !== next.state
  return { profile: next, newPerson }
}

/** The most useful question to ask next, or null when asking would not change any result. */
export function nextQuestion(profile: Profile, asked: AskField[]): AskField | null {
  if (asked.length >= MAX_FOLLOW_UPS) return null
  const needed = new Set<string>()
  for (const match of evaluateAll(profile)) {
    if (match.status !== 'check') continue
    for (const rule of unknownRules(match)) needed.add(rule.field)
  }
  return ASK_ORDER.find((f) => !asked.includes(f) && needed.has(f)) ?? null
}

/** Read a short reply ("45", "haan", "nahi", "3 lakh") as the answer to a specific question. */
function answerFor(field: AskField, raw: string): Partial<Profile> | 'skip' | null {
  const a = parseShortAnswer(raw)
  if (a.skip) return 'skip'
  switch (field) {
    case 'age':
      return a.number !== undefined && a.number >= 14 && a.number <= 120 ? { age: a.number } : null
    case 'ownsLand':
      if (a.number !== undefined && a.number > 0) return { ownsLand: true, landAcres: a.number }
      return a.yes === undefined ? null : { ownsLand: a.yes }
    case 'monthlyIncome':
      if (a.number !== undefined) return { monthlyIncome: a.number >= 100000 ? Math.round(a.number / 12) : a.number }
      return a.yes === false ? { monthlyIncome: 0 } : null
  }
}

function finish(profile: Profile, asked: AskField[], reply: BotReply): Turn {
  reply.relation = profile.relation
  if (isEmpty(profile)) {
    reply.notUnderstood = true
    return { state: { profile, asked, pending: null, retried: false }, reply }
  }
  const question = nextQuestion(profile, asked)
  if (question) {
    reply.question = question
    return { state: { profile, asked: [...asked, question], pending: question, retried: false }, reply }
  }
  const grouped = groupMatches(evaluateAll(profile))
  reply.results = {
    eligible: grouped.eligible.map((m) => m.scheme.id),
    check: grouped.check.map((m) => m.scheme.id),
  }
  return { state: { profile, asked, pending: null, retried: false }, reply }
}

/** Handle one thing the person said (spoken, typed or tapped as an example). */
export function respond(state: ConvoState, raw: string): Turn {
  const parsed = parseUtterance(raw)
  const reply: BotReply = {}
  if (parsed.privacyRisk) reply.privacy = true
  let updates = parsed.updates

  if (state.pending) {
    const answer = answerFor(state.pending, raw)
    if (answer === 'skip') {
      // fall through: the question is dropped, results are shown
    } else if (answer) {
      updates = { ...updates, ...answer }
    } else if (isEmpty(updates)) {
      if (!state.retried) {
        return {
          state: { ...state, retried: true },
          reply: { ...reply, didntCatch: true, question: state.pending, relation: state.profile.relation },
        }
      }
      reply.didntCatch = true
    }
  }

  const { profile, newPerson } = mergeProfile(state.profile, updates)
  if (newPerson) reply.newPerson = true
  const learned = definedOnly(updates)
  if (!isEmpty(learned)) reply.learned = learned
  else if (!state.pending && !isEmpty(profile)) reply.notUnderstood = true

  return finish(profile, newPerson ? [] : state.asked, reply)
}

/** The person tapped "Skip this question". */
export function skipQuestion(state: ConvoState): Turn {
  return finish(state.profile, state.asked, {})
}

/** A detail was edited from the chips. Re-run the same logic without a new utterance. */
export function editProfile(state: ConvoState, profile: Profile): ConvoState {
  const { profile: merged } = mergeProfile({}, profile)
  return { ...state, profile: merged, pending: null, retried: false }
}
