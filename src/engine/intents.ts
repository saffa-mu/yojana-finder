/**
 * Spoken commands that are not facts about the person: "next", "documents",
 * "how do I apply", "say that again", "bye". They let the whole journey
 * happen by voice, without tapping anything after the first mic press.
 *
 * Like the parser, this is plain pattern matching over normalised text in
 * Hindi, Hinglish and English, so it runs offline and is fully testable.
 */
import { SCHEMES } from './eligibility'
import { normalize, phraseRegex } from './text'
import { parseShortAnswer } from './parser'
import type { Lang } from '../data/types'

export type Command =
  | { kind: 'lang'; to: Lang }
  | { kind: 'bye' }
  | { kind: 'restart' }
  | { kind: 'repeat' }
  | { kind: 'show' }
  | { kind: 'next' }
  | { kind: 'documents' }
  | { kind: 'apply' }
  | { kind: 'save' }
  | { kind: 'yes' }
  | { kind: 'no' }
  /** "the second one", "PM Kisan ke baare mein batao" */
  | { kind: 'pick'; index?: number; id?: string }

const PHRASES = {
  bye: [
    'bye', 'goodbye', 'bye bye', 'end call', 'thats all', 'thank you', 'thanks', 'band karo', 'bas karo', 'bas',
    'khatam', 'dhanyavad', 'dhanyawad', 'shukriya', 'बाय', 'अलविदा', 'बंद करो', 'बस', 'बस करो', 'खत्म', 'धन्यवाद', 'शुक्रिया',
  ],
  restart: [
    'start over', 'start again', 'restart', 'someone else', 'phir se shuru', 'dobara shuru', 'naye sire se', 'kisi aur ke liye',
    'फिर से शुरू', 'दोबारा शुरू', 'नए सिरे से', 'किसी और के लिए',
  ],
  repeat: [
    'repeat', 'say again', 'say that again', 'once more', 'phir se bolo', 'phir se batao', 'dobara bolo', 'dobara batao',
    'kya kaha', 'फिर से बोलो', 'फिर से बताओ', 'फिर से बोलिए', 'फिर से बताइए', 'दोबारा बोलो', 'दोबारा बताओ', 'दोबारा बताइए', 'क्या कहा',
  ],
  show: ['show', 'show me', 'dikhao', 'dikha do', 'dikhaiye', 'list', 'दिखाओ', 'दिखा दो', 'दिखाइए', 'सूची'],
  next: ['next', 'next one', 'agli', 'agla', 'aage', 'aur batao', 'aur koi', 'अगली', 'अगला', 'आगे', 'और बताओ', 'और बताइए', 'और कोई'],
  documents: [
    'documents', 'document', 'papers', 'kagaz', 'kaagaz', 'kagzat', 'dastavez', 'कागज', 'कागजात', 'दस्तावेज', 'डॉक्यूमेंट',
  ],
  apply: [
    'apply', 'how to apply', 'where to apply', 'kaise', 'kahan', 'aavedan', 'avedan', 'form', 'आवेदन', 'कैसे', 'कहां', 'फॉर्म', 'अप्लाई',
  ],
  save: ['save', 'save karo', 'save it', 'sambhal lo', 'सेव', 'सेव करो', 'संभाल लो'],
  yes: ['batao', 'bataiye', 'sunao', 'zaroor', 'jarur', 'sure', 'okay', 'ok', 'theek hai', 'thik hai', 'बताओ', 'बताइए', 'सुनाओ', 'जरूर', 'ठीक है'],
}

/** "English mein baat karo", "हिंदी में बोलो": switch the conversation language by voice. */
const TO_EN = phraseRegex([
  'english', 'in english', 'english mein', 'english me', 'english main', 'speak english', 'angrezi', 'angrezi mein',
  'इंग्लिश', 'इंग्लिश में', 'अंग्रेजी', 'अंग्रेजी में',
])
const TO_HI = phraseRegex(['hindi', 'in hindi', 'hindi mein', 'hindi me', 'hindi main', 'speak hindi', 'हिंदी', 'हिन्दी', 'हिंदी में', 'हिन्दी में'])

const RE = Object.fromEntries(Object.entries(PHRASES).map(([k, v]) => [k, phraseRegex(v)])) as Record<keyof typeof PHRASES, RegExp>

const ORDINALS: Array<[number, RegExp]> = [
  [0, phraseRegex(['first', 'first one', 'pehli', 'pahli', 'pehla', 'पहली', 'पहला'])],
  [1, phraseRegex(['second', 'second one', 'dusri', 'doosri', 'dusra', 'दूसरी', 'दूसरा'])],
  [2, phraseRegex(['third', 'teesri', 'tisri', 'तीसरी', 'तीसरा'])],
  [3, phraseRegex(['fourth', 'chauthi', 'चौथी', 'चौथा'])],
  [4, phraseRegex(['fifth', 'paanchvi', 'panchvi', 'पांचवी', 'पांचवीं'])],
]

/** Scheme names as people say them: "PM Kisan", "पीएम किसान", "fasal bima". */
const SCHEME_NAMES = SCHEMES.map((s) => ({
  id: s.id,
  re: phraseRegex([s.shortName.en, s.shortName.hi, s.id.replace(/-/g, ' ')]),
}))

const hit = (re: RegExp, text: string) => {
  re.lastIndex = 0
  const found = re.test(text)
  re.lastIndex = 0
  return found
}

/**
 * Read an utterance as a command. Only called when it told us nothing new
 * about the person, so "main kisan hoon" is never mistaken for a command.
 */
export function detectCommand(raw: string): Command | null {
  const text = normalize(raw)
  if (!text) return null
  if (hit(TO_EN, text)) return { kind: 'lang', to: 'en' }
  if (hit(TO_HI, text)) return { kind: 'lang', to: 'hi' }
  // Most specific first: "phir se shuru" is a restart, "phir se bolo" a repeat.
  if (hit(RE.restart, text)) return { kind: 'restart' }
  if (hit(RE.repeat, text)) return { kind: 'repeat' }
  if (hit(RE.bye, text)) return { kind: 'bye' }
  if (hit(RE.save, text)) return { kind: 'save' }
  if (hit(RE.documents, text)) return { kind: 'documents' }
  if (hit(RE.apply, text)) return { kind: 'apply' }
  if (hit(RE.show, text)) return { kind: 'show' }
  const named = SCHEME_NAMES.find((s) => hit(s.re, text))
  if (named) return { kind: 'pick', id: named.id }
  const ordinal = ORDINALS.find(([, re]) => hit(re, text))
  if (ordinal) return { kind: 'pick', index: ordinal[0] }
  if (hit(RE.next, text)) return { kind: 'next' }
  const short = parseShortAnswer(raw)
  if (short.yes === false) return { kind: 'no' }
  if (short.yes === true || hit(RE.yes, text)) return { kind: 'yes' }
  return null
}
