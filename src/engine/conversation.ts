/**
 * The conversation loop: one utterance in, one structured reply out.
 *
 * Replies are data (what was learned, which question to ask, which schemes
 * matched, which scheme we are talking about), not sentences. The UI renders
 * them in the current language, so switching हिंदी ⇄ English re-renders the
 * whole chat and no text is ever generated from outside the seeded catalogue.
 *
 * After the results, the person can keep going by voice alone: hear each
 * scheme, its documents and how to apply, save it, or say "bye".
 */
import type { Lang, MatchStatus, Profile, ProfileField, Relation } from '../data/types'
import { evaluateAll, groupMatches, unknownRules } from './eligibility'
import { detectCommand, type Command } from './intents'
import { parseShortAnswer, parseUtterance } from './parser'

/** Fields we are allowed to ask about. Ration card etc. stay as "check one thing". */
export type AskField = 'age' | 'ownsLand' | 'monthlyIncome'
const ASK_ORDER: AskField[] = ['age', 'ownsLand', 'monthlyIncome']
export const MAX_FOLLOW_UPS = 3

/** What we last told the person about the schemes, so "haan" means the obvious next thing. */
export type TourPart = 'offer' | 'summary' | 'documents' | 'apply'

export interface Tour {
  /** Index into the matched schemes (eligible first, then "check one thing"); -1 before the first. */
  at: number
  part: TourPart
}

export interface ConvoState {
  profile: Profile
  /** Questions already asked for this person (never asked twice). */
  asked: AskField[]
  /** The question we are waiting on, if any. */
  pending: AskField | null
  /** We already re-asked the pending question once. */
  retried: boolean
  /** Talking through the results one scheme at a time. */
  tour: Tour | null
}

export const INITIAL_CONVO: ConvoState = { profile: {}, asked: [], pending: null, retried: false, tour: null }

export interface SchemeTalk {
  id: string
  part: 'summary' | 'documents' | 'apply' | 'saved'
  index: number
  total: number
  status: MatchStatus
  /** For "check one thing" schemes: the facts still to confirm. */
  confirm?: ProfileField[]
}

export interface BotReply {
  privacy?: boolean
  /** The person started describing someone else, so we started a fresh profile. */
  newPerson?: boolean
  learned?: Partial<Profile>
  /** The field just answered, so the reply can stay short ("Okay, 45."). */
  answered?: AskField
  notUnderstood?: boolean
  didntCatch?: boolean
  question?: AskField
  results?: { eligible: string[]; check: string[] }
  relation?: Relation
  /** One scheme read out by voice. */
  scheme?: SchemeTalk
  /** Every scheme has been read out. */
  tourEnd?: boolean
  /** The person said "no" to hearing more. */
  declined?: boolean
  /** Hints for what the person can say next, when they seem stuck. */
  hint?: 'start' | 'tour'
  /** UI actions: end the conversation, repeat the last reply, open the results. */
  bye?: boolean
  /** The person asked to talk in the other language. */
  switchLang?: Lang
  repeat?: boolean
  show?: boolean
  restart?: boolean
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

/** Only the facts that change something; repeating "I am a farmer" is not news. */
function newFacts(prev: Profile, updates: Partial<Profile>): Partial<Profile> {
  const out: Partial<Profile> = {}
  for (const [k, v] of Object.entries(definedOnly(updates)) as Array<[keyof Profile, unknown]>) {
    if (prev[k] !== v) (out as Record<string, unknown>)[k] = v
  }
  // "Myself" is the default; saying it about yourself again is not news.
  if (out.relation === 'self' && prev.relation === undefined && !isEmpty(prev)) delete out.relation
  return out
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

/** Schemes to talk through, in the order they are listed: likely eligible, then "check one thing". */
export function tourMatches(profile: Profile) {
  const grouped = groupMatches(evaluateAll(profile))
  return [...grouped.eligible, ...grouped.check]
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
    reply.hint = 'start'
    return { state: { ...INITIAL_CONVO, profile, asked }, reply }
  }
  const question = nextQuestion(profile, asked)
  if (question) {
    reply.question = question
    return { state: { profile, asked: [...asked, question], pending: question, retried: false, tour: null }, reply }
  }
  const grouped = groupMatches(evaluateAll(profile))
  reply.results = {
    eligible: grouped.eligible.map((m) => m.scheme.id),
    check: grouped.check.map((m) => m.scheme.id),
  }
  const tour: Tour | null = reply.results.eligible.length + reply.results.check.length ? { at: -1, part: 'offer' } : null
  return { state: { profile, asked, pending: null, retried: false, tour }, reply }
}

/** Talk about scheme number `at` (or say we have covered them all). */
function tell(state: ConvoState, at: number, part: SchemeTalk['part']): Turn {
  const list = tourMatches(state.profile)
  const relation = state.profile.relation
  if (at >= list.length) {
    return { state: { ...state, tour: { at: list.length, part: 'apply' } }, reply: { tourEnd: true, relation } }
  }
  const match = list[at]
  const scheme: SchemeTalk = { id: match.scheme.id, part, index: at, total: list.length, status: match.status }
  if (match.status === 'check') scheme.confirm = unknownRules(match).map((r) => r.field)
  const nextPart: TourPart = part === 'saved' ? 'summary' : part
  return { state: { ...state, tour: { at, part: nextPart } }, reply: { scheme, relation } }
}

/** Commands that make sense whatever stage the conversation is at. */
function globalCommand(state: ConvoState, cmd: Command, reply: BotReply): Turn | null {
  const relation = state.profile.relation
  switch (cmd.kind) {
    case 'lang':
      // Carry on where we were: re-ask the open question in the new language.
      return { state, reply: { ...reply, switchLang: cmd.to, relation, question: state.pending ?? undefined } }
    case 'bye':
      return { state, reply: { ...reply, bye: true, relation } }
    case 'repeat':
      return { state, reply: { ...reply, repeat: true, relation } }
    case 'restart':
      return { state: INITIAL_CONVO, reply: { ...reply, restart: true } }
    case 'show':
      if (isEmpty(state.profile)) return null
      return { state, reply: { ...reply, show: true, relation } }
    default:
      return null
  }
}

/** Voice navigation through the results: "haan", "agli", "kagaz", "kaise apply karein", "save karo". */
function tourCommand(state: ConvoState, cmd: Command, reply: BotReply): Turn | null {
  const tour = state.tour
  if (!tour) return null
  const current = Math.max(tour.at, 0)
  let turn: Turn
  switch (cmd.kind) {
    case 'yes': {
      // "Yes" means the next natural step after what we just said.
      const step: Record<TourPart, [number, SchemeTalk['part']]> = {
        offer: [0, 'summary'],
        summary: [current, 'documents'],
        documents: [current, 'apply'],
        apply: [current + 1, 'summary'],
      }
      turn = tell(state, ...step[tour.part])
      break
    }
    case 'next':
      turn = tell(state, tour.at + 1, 'summary')
      break
    case 'documents':
      turn = tell(state, current, 'documents')
      break
    case 'apply':
      turn = tell(state, current, 'apply')
      break
    case 'save':
      turn = tell(state, current, 'saved')
      break
    case 'pick': {
      const list = tourMatches(state.profile)
      const index = cmd.id ? list.findIndex((m) => m.scheme.id === cmd.id) : (cmd.index ?? -1)
      if (index < 0 || index >= list.length) return null
      turn = tell(state, index, 'summary')
      break
    }
    case 'no':
      return { state, reply: { ...reply, declined: true, relation: state.profile.relation } }
    default:
      return null
  }
  return { state: turn.state, reply: { ...reply, ...turn.reply } }
}

/** Handle one thing the person said (spoken, typed or tapped as an example). */
export function respond(state: ConvoState, raw: string): Turn {
  const parsed = parseUtterance(raw)
  const reply: BotReply = {}
  if (parsed.privacyRisk) reply.privacy = true
  let updates = parsed.updates
  let answered: AskField | undefined

  if (state.pending) {
    const answer = answerFor(state.pending, raw)
    if (answer === 'skip') {
      // fall through: the question is dropped, results are shown
    } else if (answer) {
      updates = { ...updates, ...answer }
      answered = state.pending
    } else if (isEmpty(newFacts(state.profile, updates))) {
      const cmd = detectCommand(raw)
      const handled = cmd && globalCommand(state, cmd, reply)
      if (handled) return handled
      if (!state.retried) {
        return {
          state: { ...state, retried: true },
          reply: { ...reply, didntCatch: true, question: state.pending, relation: state.profile.relation },
        }
      }
      reply.didntCatch = true
    }
  } else if (isEmpty(newFacts(state.profile, updates))) {
    // Nothing new about the person: maybe a command ("agli", "kagaz", "bye").
    const cmd = detectCommand(raw)
    const handled = cmd && (globalCommand(state, cmd, reply) ?? tourCommand(state, cmd, reply))
    if (handled) return handled
    if (!isEmpty(state.profile)) {
      return {
        state,
        reply: { ...reply, notUnderstood: true, hint: state.tour ? 'tour' : 'start', relation: state.profile.relation },
      }
    }
  }

  const learned = newFacts(state.profile, updates)
  const { profile, newPerson } = mergeProfile(state.profile, updates)
  if (newPerson) reply.newPerson = true
  if (!isEmpty(learned)) reply.learned = learned
  if (answered) reply.answered = answered

  return finish(profile, newPerson ? [] : state.asked, reply)
}

/** The person tapped "Skip this question". */
export function skipQuestion(state: ConvoState): Turn {
  return finish(state.profile, state.asked, {})
}

/** A detail was edited from the chips. Re-run the same logic without a new utterance. */
export function editProfile(state: ConvoState, profile: Profile): ConvoState {
  const { profile: merged } = mergeProfile({}, profile)
  return { ...state, profile: merged, pending: null, retried: false, tour: null }
}
