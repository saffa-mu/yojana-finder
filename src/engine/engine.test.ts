import { describe, expect, it } from 'vitest'
import { INITIAL_CONVO, MAX_FOLLOW_UPS, respond, skipQuestion, type ConvoState } from './conversation'
import { SCHEMES, evaluateAll, groupMatches, isOfficialUrl, summarize } from './eligibility'
import { parseUtterance, redactSecrets } from './parser'
import { normalize } from './text'
import { EXAMPLES, renderReply } from '../i18n'
import type { Profile } from '../data/types'

/** Run several utterances through the conversation, like a real session. */
function talk(...lines: string[]): { state: ConvoState; last: ReturnType<typeof respond> } {
  let state = INITIAL_CONVO
  let last = respond(state, lines[0])
  state = last.state
  for (const line of lines.slice(1)) {
    last = respond(state, line)
    state = last.state
  }
  return { state, last }
}

function eligibleIds(profile: Profile): string[] {
  return groupMatches(evaluateAll(profile)).eligible.map((m) => m.scheme.id)
}
function checkIds(profile: Profile): string[] {
  return groupMatches(evaluateAll(profile)).check.map((m) => m.scheme.id)
}

describe('normalize', () => {
  it('folds nukta, chandrabindu, Devanagari digits and number words', () => {
    expect(normalize('ज़मीन')).toBe(normalize('जमीन'))
    expect(normalize('हूँ')).toBe('हूं')
    expect(normalize('७२ साल')).toBe('72 साल')
    expect(normalize('दो एकड़')).toBe('2 एकड')
    expect(normalize('seventy two years')).toBe('72 years')
    expect(normalize('12,000 a month')).toBe('12000 a month')
  })

  it('keeps the English verb "do" unless a unit follows', () => {
    expect(normalize('what do I get')).toBe('what do i get')
    expect(normalize('do acre')).toBe('2 acre')
  })
})

describe('demo scenario 1: farmer from Haryana with two acres', () => {
  for (const line of [EXAMPLES.hi[0], EXAMPLES.en[0], 'main haryana ka kisan hoon, mere paas do ekad zameen hai']) {
    it(`understands: ${line}`, () => {
      const { updates } = parseUtterance(line)
      expect(updates).toMatchObject({ occupation: 'farmer', state: 'Haryana', landAcres: 2, ownsLand: true })
    })
  }

  it('asks for age first, then shows farming schemes and age-appropriate insurance', () => {
    const first = respond(INITIAL_CONVO, EXAMPLES.hi[0])
    expect(first.reply.question).toBe('age')
    const second = respond(first.state, '45')
    expect(second.state.profile.age).toBe(45)
    const ids = second.reply.results?.eligible ?? []
    expect(ids).toEqual(expect.arrayContaining(['pm-kisan', 'pmfby', 'kcc', 'pmsby', 'pmjjby']))
    expect(ids).not.toContain('haryana-oas')
  })

  it('drops life cover above 50 but keeps accident cover', () => {
    const { last } = talk(EXAMPLES.en[0], 'I am 55 years old')
    expect(last.reply.results?.eligible).toContain('pmsby')
    expect(last.reply.results?.eligible).not.toContain('pmjjby')
  })
})

describe('demo scenario 2: 72-year-old mother in Rohtak with no income', () => {
  const lines = [
    EXAMPLES.hi[1],
    EXAMPLES.en[1],
    'My mother is 72 years old, lives in Rohtak, Haryana, and has no income',
    'My mother is 72, she lives in Rohtak Haryana, no income',
  ]
  for (const line of lines) {
    it(`understands: ${line}`, () => {
      const { updates } = parseUtterance(line)
      expect(updates).toMatchObject({ relation: 'mother', gender: 'female', age: 72, state: 'Haryana', district: 'Rohtak', monthlyIncome: 0 })
    })
  }

  it('finds Vay Vandana and the Haryana pension without a follow-up', () => {
    const { reply } = respond(INITIAL_CONVO, EXAMPLES.en[1])
    expect(reply.question).toBeUndefined()
    expect(reply.results?.eligible).toEqual(expect.arrayContaining(['vay-vandana', 'haryana-oas']))
    expect(reply.results?.eligible).not.toContain('pmsby') // 72 is above the 70 limit
  })
})

describe('demo scenario 3: construction worker from Bihar in Delhi', () => {
  for (const line of [EXAMPLES.en[2], EXAMPLES.hi[2], 'main 28 saal ka hoon, bihar se hoon, delhi mein mazdoori karta hoon, mahine ke 12000 kamata hoon']) {
    it(`understands: ${line}`, () => {
      const { updates } = parseUtterance(line)
      expect(updates).toMatchObject({ age: 28, state: 'Delhi', homeState: 'Bihar', migrant: true, monthlyIncome: 12000 })
      expect(['construction', 'unorganised']).toContain(updates.occupation)
    })
  }

  it('matches worker schemes and puts ration portability under "check one thing"', () => {
    const { reply } = respond(INITIAL_CONVO, EXAMPLES.en[2])
    expect(reply.question).toBeUndefined()
    expect(reply.results?.eligible).toEqual(expect.arrayContaining(['e-shram', 'pm-sym', 'pmsby', 'pmjjby']))
    expect(reply.results?.check).toEqual(['onorc'])
  })
})

describe('demo scenario 4: first-time mother', () => {
  for (const line of [EXAMPLES.hi[3], EXAMPLES.en[3], 'main pehli baar maa banne wali hoon']) {
    it(`understands: ${line}`, () => {
      expect(parseUtterance(line).updates).toMatchObject({ pregnant: true, childNumber: 1, gender: 'female' })
    })
  }

  it('finds Matru Vandana straight away', () => {
    const { reply, state } = respond(INITIAL_CONVO, EXAMPLES.hi[3])
    expect(eligibleIds(state.profile)).toContain('pmmvy')
    expect(reply.question).toBe('age') // insurance depends on age
  })
})

describe('eligibility rules', () => {
  it('excludes income-tax payers from PM-KISAN', () => {
    const profile: Profile = { occupation: 'farmer', ownsLand: true, incomeTaxPayer: true }
    const match = evaluateAll(profile).find((m) => m.scheme.id === 'pm-kisan')
    expect(match?.status).toBe('notEligible')
  })

  it('keeps PM-KISAN "likely eligible" when tax status is unknown (shown as a note)', () => {
    expect(eligibleIds({ occupation: 'farmer', ownsLand: true })).toContain('pm-kisan')
  })

  it('needs land for PM-KISAN', () => {
    const { updates } = parseUtterance('main kisan hoon, zameen nahi hai')
    expect(updates.ownsLand).toBe(false)
    expect(eligibleIds({ ...updates })).not.toContain('pm-kisan')
  })

  it('hides schemes whose key fact is unknown', () => {
    expect(checkIds({ state: 'Delhi' })).not.toContain('pmmvy')
    expect(eligibleIds({})).toEqual([])
  })

  it('sums yearly cash and counts covers', () => {
    const eligible = groupMatches(evaluateAll({ occupation: 'farmer', ownsLand: true, age: 45, state: 'Haryana' })).eligible
    const s = summarize(eligible)
    expect(s.annualCash).toBe(6000)
    expect(s.covers).toBe(3) // crop, accident, life
  })
})

describe('negation and booleans', () => {
  it.each([
    ['I dont have a ration card', false],
    ['ration card nahi hai', false],
    ['mere paas ration card hai', true],
    ['मेरे पास राशन कार्ड नहीं है', false],
  ])('%s → ration card %s', (line, expected) => {
    expect(parseUtterance(line).updates.hasRationCard).toBe(expected)
  })

  it('does not read a duration as an age', () => {
    expect(parseUtterance('pichhle 5 saal se kheti karta hoon').updates.age).toBeUndefined()
    expect(parseUtterance('10 saal se delhi mein hoon').updates.age).toBeUndefined()
  })
})

describe('follow-ups', () => {
  it('never asks more than three questions or the same one twice', () => {
    let state = respond(INITIAL_CONVO, 'I live in Delhi').state
    const asked: string[] = []
    for (let i = 0; i < 6; i++) {
      if (state.pending) asked.push(state.pending)
      state = skipQuestion(state).state
    }
    expect(asked.length).toBeLessThanOrEqual(MAX_FOLLOW_UPS)
    expect(new Set(asked).size).toBe(asked.length)
  })

  it('re-asks once when the answer is not understood, then moves on', () => {
    const first = respond(INITIAL_CONVO, EXAMPLES.en[0])
    const second = respond(first.state, 'hmm')
    expect(second.reply.didntCatch).toBe(true)
    expect(second.reply.question).toBe('age')
    const third = respond(second.state, 'hmm')
    expect(third.state.pending).toBeNull()
  })

  it('starts a fresh profile when the person switches to a family member', () => {
    const { last } = talk(EXAMPLES.en[0], '40', EXAMPLES.en[1])
    expect(last.reply.newPerson).toBe(true)
    expect(last.state.profile.occupation).toBeUndefined()
    expect(last.state.profile.relation).toBe('mother')
  })
})

describe('privacy', () => {
  it('flags and masks Aadhaar-like numbers and OTPs', () => {
    expect(parseUtterance('my aadhaar number is 1234 5678 9012').privacyRisk).toBe(true)
    expect(parseUtterance('OTP is 482913').privacyRisk).toBe(true)
    expect(redactSecrets('aadhaar 1234 5678 9012')).toBe('aadhaar ••••')
    expect(redactSecrets('otp is 482913')).toBe('otp is ••••')
    expect(parseUtterance(EXAMPLES.en[2]).privacyRisk).toBe(false)
  })
})

describe('catalogue integrity', () => {
  it('links only to official government portals', () => {
    for (const s of SCHEMES) expect(isOfficialUrl(s.apply.url), s.id).toBe(true)
    expect(isOfficialUrl('http://pmkisan.gov.in')).toBe(false)
    expect(isOfficialUrl('https://pmkisan.gov.in.evil.com')).toBe(false)
  })

  it('has every text in both languages', () => {
    for (const s of SCHEMES) {
      for (const b of [s.title, s.benefit, s.shortName, s.apply.online, s.apply.offline, ...s.documents]) {
        expect(b.en.trim(), s.id).not.toBe('')
        expect(b.hi.trim(), s.id).not.toBe('')
      }
    }
  })
})

describe('replies', () => {
  it('renders the same reply in Hindi and English, using only catalogue names', () => {
    const { last } = talk(EXAMPLES.hi[0], '45')
    const hiText = renderReply(last.reply, 'hi')
    const enText = renderReply(last.reply, 'en')
    expect(hiText).toContain('पीएम किसान')
    expect(enText).toContain('PM-KISAN')
    expect(enText).toMatch(/I found \d+ schemes for you/)
    expect(hiText).toMatch(/आपके लिए \d+ योजनाएं मिल रही हैं/)
  })

  it('acknowledges in plain words, not as a list of form fields', () => {
    const first = respond(INITIAL_CONVO, EXAMPLES.en[0])
    const text = renderReply(first.reply, 'en')
    expect(text).toContain('a farmer in Haryana')
    expect(text).toContain('2 acres of land')
    expect(text).not.toMatch(/Land:|I understood:/)
    expect(text.trim().endsWith('How old are you?')).toBe(true)
  })

  it('never asks the person to tap anything', () => {
    const { last } = talk(EXAMPLES.hi[0], '45')
    expect(renderReply(last.reply, 'en')).not.toMatch(/tap/i)
    expect(renderReply(last.reply, 'hi')).not.toContain('दबाएं')
  })
})

describe('voice navigation after the results', () => {
  const afterResults = () => talk(EXAMPLES.hi[0], '45').state

  it('offers the first scheme, then walks summary → documents → how to apply → next on "haan"', () => {
    let state = afterResults()
    expect(state.tour).toEqual({ at: -1, part: 'offer' })
    const parts: string[] = []
    for (let i = 0; i < 4; i++) {
      const turn = respond(state, 'haan')
      state = turn.state
      parts.push(`${turn.reply.scheme?.id}:${turn.reply.scheme?.part}`)
    }
    expect(parts).toEqual(['pm-kisan:summary', 'pm-kisan:documents', 'pm-kisan:apply', 'pmfby:summary'])
  })

  it('understands next, documents, how to apply, a scheme by name and by position', () => {
    const state = afterResults()
    expect(respond(state, 'agli').reply.scheme).toMatchObject({ id: 'pm-kisan', part: 'summary' })
    expect(respond(state, 'kagaz batao').reply.scheme).toMatchObject({ id: 'pm-kisan', part: 'documents' })
    expect(respond(state, 'apply kaise karein').reply.scheme).toMatchObject({ part: 'apply' })
    expect(respond(state, 'fasal bima ke baare mein batao').reply.scheme).toMatchObject({ id: 'pmfby', part: 'summary' })
    expect(respond(state, 'teesri wali').reply.scheme).toMatchObject({ id: 'kcc' })
  })

  it('says when every scheme has been covered', () => {
    let state = afterResults()
    let turn = respond(state, 'agli')
    for (let i = 0; i < 10 && !turn.reply.tourEnd; i++) {
      state = turn.state
      turn = respond(state, 'next')
    }
    expect(turn.reply.tourEnd).toBe(true)
  })

  it('handles bye, repeat, show, restart, save and no in Hindi, Hinglish and English', () => {
    const state = afterResults()
    expect(respond(state, 'bas').reply.bye).toBe(true)
    expect(respond(state, 'thank you bye').reply.bye).toBe(true)
    expect(respond(state, 'फिर से बोलो').reply.repeat).toBe(true)
    expect(respond(state, 'dikhao').reply.show).toBe(true)
    expect(respond(state, 'nahi').reply.declined).toBe(true)
    expect(respond(state, 'save karo').reply.scheme).toMatchObject({ id: 'pm-kisan', part: 'saved' })
    const restart = respond(state, 'kisi aur ke liye dekhna hai')
    expect(restart.reply.restart).toBe(true)
    expect(restart.state.profile).toEqual({})
  })

  it('still treats new facts as facts, not commands', () => {
    const turn = respond(afterResults(), 'mere paas ration card hai')
    expect(turn.state.profile.hasRationCard).toBe(true)
    expect(turn.reply.scheme).toBeUndefined()
  })

  it('lets the person say bye in the middle of a question', () => {
    const first = respond(INITIAL_CONVO, EXAMPLES.en[0])
    expect(first.state.pending).toBe('age')
    expect(respond(first.state, 'bye').reply.bye).toBe(true)
  })

  it('switches language by voice and re-asks the open question', () => {
    const first = respond(INITIAL_CONVO, EXAMPLES.hi[0])
    const toEn = respond(first.state, 'English mein baat karo')
    expect(toEn.reply).toMatchObject({ switchLang: 'en', question: 'age' })
    expect(renderReply(toEn.reply, 'en')).toContain('How old are you?')
    expect(respond(afterResults(), 'हिंदी में बोलो').reply.switchLang).toBe('hi')
    expect(respond(afterResults(), 'इंग्लिश में बताओ').reply.switchLang).toBe('en')
  })

  it('gives command hints when it does not understand during the tour', () => {
    const turn = respond(afterResults(), 'hmm')
    expect(turn.reply).toMatchObject({ notUnderstood: true, hint: 'tour' })
    expect(renderReply(turn.reply, 'en')).toContain('“next”')
  })
})
