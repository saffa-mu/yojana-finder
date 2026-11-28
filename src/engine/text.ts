/**
 * Text helpers shared by the parser and the UI.
 *
 * Speech engines return Hindi in Devanagari ("मेरे पास दो एकड़ ज़मीन है"),
 * romanised Hinglish ("mere paas do ekad zameen hai") or English. We fold
 * all of them into one predictable form before any pattern runs.
 */

/** Hindi / Hinglish / English number words → numeric value. */
const NUMBER_WORDS: Record<string, number> = {
  // English
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50,
  sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100, half: 0.5,
  // Romanised Hindi ("saath" is skipped on purpose: it also means "with")
  ek: 1, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, chhah: 6, saat: 7, aath: 8,
  nau: 9, das: 10, gyarah: 11, barah: 12, baarah: 12, terah: 13, chaudah: 14, pandrah: 15,
  solah: 16, satrah: 17, atharah: 18, unnis: 19, bees: 20, pachees: 25, tees: 30, chalis: 40,
  chaalis: 40, pachas: 50, pachaas: 50, sattar: 70, assi: 80, nabbe: 90, sau: 100,
  dedh: 1.5, dhai: 2.5, dhaai: 2.5, aadha: 0.5,
  // Devanagari (normalised: no nukta, chandrabindu folded into anusvara)
  'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पांच': 5, 'छह': 6, 'छ': 6, 'सात': 7, 'आठ': 8, 'नौ': 9,
  'दस': 10, 'ग्यारह': 11, 'बारह': 12, 'तेरह': 13, 'चौदह': 14, 'पंद्रह': 15, 'सोलह': 16,
  'सत्रह': 17, 'अठारह': 18, 'उन्नीस': 19, 'बीस': 20, 'पच्चीस': 25, 'तीस': 30, 'पैंतीस': 35,
  'चालीस': 40, 'पैंतालीस': 45, 'पचास': 50, 'पचपन': 55, 'साठ': 60, 'पैंसठ': 65, 'सत्तर': 70,
  'बहत्तर': 72, 'पचहत्तर': 75, 'अस्सी': 80, 'नब्बे': 90, 'सौ': 100, 'डेढ': 1.5, 'ढाई': 2.5, 'आधा': 0.5,
}

// "do" (2) is only safe to convert when a unit follows it, otherwise it eats the English verb.
const UNIT_AFTER_DO = /^(acres?|ekad|ekar|bigha|bighe|killa|kille|saal|sal|hazaar|hazar|lakh|bachche|bacche)$/

/**
 * Fold a raw utterance into lower-case, single-spaced text with digits.
 * Commas, dandas and sentence ends become a standalone "," token so that
 * negation checks never leak across clauses.
 */
export function normalize(input: string): string {
  let s = input
    .normalize('NFD')
    .replace(/़/g, '') // nukta: ज़ → ज, ड़ → ड
    .replace(/ँ/g, 'ं') // chandrabindu → anusvara: हूँ → हूं
    .normalize('NFC')
    .toLowerCase()

  s = s.replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966)) // ०-९ → 0-9
  s = s.replace(/(\d),(?=\d)/g, '$1') // 12,000 → 12000 (also Indian 1,20,000)
  s = s.replace(/(\d)k\b/g, '$1 k') // 12k → 12 k
  s = s.replace(/₹/g, ' ₹ ')
  s = s.replace(/\brs\b\.?/g, ' ₹ ')
  s = s.replace(/['’‘`]/g, '') // i'm → im, don't → dont
  s = s.replace(/(?<!\d)\.|\.(?!\d)/g, ' , ') // sentence dots, but keep 2.5
  s = s.replace(/[,।॥!?;:]/g, ' , ')
  s = s.replace(/[^\p{L}\p{M}\p{N}₹.,\s]/gu, ' ')
  s = s.replace(/\s+/g, ' ').trim()
  return wordsToDigits(s)
}

function wordsToDigits(s: string): string {
  const tokens = s.split(' ')
  const out: string[] = []
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i]
    let value: number | undefined = NUMBER_WORDS[tok]
    if (tok === 'do') value = UNIT_AFTER_DO.test(tokens[i + 1] ?? '') ? 2 : undefined
    if (value === undefined) {
      out.push(tok)
      continue
    }
    // "seventy two" → 72
    const prev = out.length ? Number(out[out.length - 1]) : NaN
    if (value < 10 && Number.isInteger(value) && prev >= 20 && prev % 10 === 0 && prev < 100) {
      out[out.length - 1] = String(prev + value)
    } else {
      out.push(String(value))
    }
  }
  return out.join(' ')
}

/** Escape a phrase for use inside a RegExp. */
function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Build a whole-token regex for a list of phrases. JavaScript's \b does not
 * understand Devanagari, so we anchor on spaces / string edges instead.
 * Phrases are normalised the same way as user input, so the lexicon can be
 * written with natural spelling (ज़मीन, हूँ, एकड़).
 */
export function phraseRegex(phrases: readonly string[], flags = 'g'): RegExp {
  const alts = [...new Set(phrases.map((p) => normalize(p)))]
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map(escapeRe)
  return new RegExp(`(?<=^|\\s)(?:${alts.join('|')})(?=\\s|$)`, flags)
}

/** True when any phrase occurs as whole tokens in already-normalised text. */
export function hasPhrase(text: string, re: RegExp): boolean {
  re.lastIndex = 0
  const hit = re.test(text)
  re.lastIndex = 0
  return hit
}

/** Format rupees the Indian way: ₹12,000 · ₹3 lakh. */
export function formatRupees(amount: number, lang: 'en' | 'hi'): string {
  if (amount >= 100000 && amount % 10000 === 0) {
    const lakh = amount / 100000
    return `₹${Number.isInteger(lakh) ? lakh : lakh.toFixed(1)} ${lang === 'hi' ? 'लाख' : 'lakh'}`
  }
  return `₹${Math.round(amount).toLocaleString('en-IN')}`
}

/** Make on-screen text pleasant for text-to-speech ("₹6,000" → "6,000 rupees"). */
export function toSpeech(text: string, lang: 'en' | 'hi'): string {
  const word = lang === 'hi' ? 'रुपये' : 'rupees'
  return text
    .replace(/₹\s?([\d,.]+(?:\s(?:lakh|लाख))?)/g, `$1 ${word}`)
    .replace(/[“”"]/g, '')
}
