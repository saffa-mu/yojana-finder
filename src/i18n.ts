/**
 * Every word the interface shows or speaks, in Hindi and English.
 * Plain words over official jargon; the official scheme name is shown
 * once, under the plain title, so people can match it on a portal.
 */
import type { AskField, BotReply, SchemeTalk } from './engine/conversation'
import { CITIES, STATES } from './engine/lexicon'
import { getScheme } from './engine/eligibility'
import { formatRupees } from './engine/text'
import type { Lang, Occupation, Profile, ProfileField, Relation, Rule, SchemeCategory } from './data/types'

const en = {
  appName: 'Yojana Finder',
  tagline: 'Find government schemes by speaking',
  langLabel: 'Language',
  skipLink: 'Skip to main content',
  tabTalk: 'Talk',
  tabSchemes: 'Schemes',
  tabApplied: 'Applications',
  speak: 'Speak',
  listening: 'Listening… go ahead',
  stopSpeaking: 'Stop reading',
  typeInstead: 'Type instead',
  hideKeyboard: 'Hide typing',
  typePlaceholder: 'For example: I am a farmer from Haryana',
  send: 'Send',
  micUnavailable: 'Voice input does not work in this browser. Type below or tap an example. Chrome or Edge on Android support voice.',
  micDenied: 'The microphone is blocked. Allow it in your browser settings, or type below.',
  noSpeech: 'I did not hear anything. Tap the mic and speak again.',
  micError: 'The microphone stopped working. Try again or type below.',
  tryExamples: 'Or tap an example to see how it works',
  understoodTitle: 'What I understood',
  tapToEdit: 'Tap a detail to change it.',
  addDetail: 'Add a detail',
  seeSchemes: (n: number) => (n === 1 ? 'See 1 scheme' : `See ${n} schemes`),
  startOver: 'Start over',
  skip: 'Skip this question',
  callMode: 'Call mode',
  you: 'You',
  assistant: 'Sahayika',
  resultsTitle: (forWhom: string) => `Schemes ${forWhom}`,
  likelyEligible: 'Likely eligible',
  checkOne: 'Check one thing',
  notMatchTitle: (n: number) => (n === 1 ? '1 scheme does not match' : `${n} schemes do not match`),
  why: 'Why it matches',
  check: 'Check',
  yearlyCash: 'a year in cash benefits',
  oneTimeCash: 'one-time payment',
  covers: (n: number): string => (n === 1 ? 'insurance cover' : 'insurance covers'),
  schemesCount: (n: number): string => (n === 1 ? 'scheme you likely qualify for' : 'schemes you likely qualify for'),
  emptyTitle: 'Tell me about yourself first',
  emptyBody: 'Speak on the Talk screen. Say where you live, what work you do and your age.',
  noMatchBody: 'No scheme in this list fits yet. Add your age, your work or your state.',
  goTalk: 'Start talking',
  readAloud: 'Read aloud',
  save: 'Save',
  saved: 'Saved',
  share: 'Share on WhatsApp',
  whatYouGet: 'What you get',
  whoCanGet: 'Who can get it',
  documents: 'Documents to keep ready',
  docsProgress: (a: number, b: number) => `${a} of ${b} ready`,
  howToApply: 'How to apply',
  online: 'Online',
  offline: 'In person',
  openPortal: 'Open the official site',
  markApplied: 'I have applied',
  appliedTrack: 'Applied. See it in My applications',
  back: 'Back to schemes',
  notFound: 'This scheme is not in the list.',
  appsTitle: 'My applications',
  demoNote: 'Demo tracker. It is not connected to any government system. Update the steps yourself.',
  emptyApps: 'Nothing here yet. Open a scheme and tap “I have applied” to track it.',
  refLabel: 'Reference number (optional)',
  refHint: 'From your receipt',
  steps: ['Applied', 'Verification', 'Approved', 'Paid'],
  nextStep: (s: string) => `Mark as ${s.toLowerCase()}`,
  done: 'All steps done',
  remove: 'Remove',
  appliedOn: (d: string) => `Applied on ${d}`,
  footer: 'Independent helper. Confirm on the official portal before applying.',
  footer2: 'Applying is free and needs no agent. We never ask for your Aadhaar number, OTP or bank details.',
  callTitle: 'Call mode',
  callIntro: 'Hands-free, like a phone call. I ask, you answer. Say “bye” to end the call.',
  startCall: 'Start call',
  endCall: 'End call',
  callSpeaking: 'Speaking',
  callListening: 'Listening',
  callThinking: 'Thinking',
  callPaused: 'Paused. Tap the mic to continue.',
  callEnded: 'Call ended.',
  callUnsupported: 'Call mode needs voice input, which this browser does not support. Use Chrome or Edge.',
  savedTitle: 'Saved schemes',
  youSaid: 'You said',
  backHome: 'Back to talk',
  speakSub: 'बोलिए',
  editTitle: 'Change detail',
  cancel: 'Cancel',
  apply: 'Save',
  yes: 'Yes',
  no: 'No',
  choose: 'Choose',
  personas: ['Farmer', 'Elderly mother', 'Migrant worker', 'Expecting mother'],
  settings: 'Voice settings',
  settingsTitle: 'Voice and privacy',
  voiceLabel: 'Voice',
  voiceAuto: 'Best available',
  speedLabel: 'Speaking speed',
  speedSlow: 'Slow',
  speedNormal: 'Normal',
  playSample: 'Play a sample',
  voiceSample: 'Namaste! This is how I will read your answers.',
  noVoices: 'This browser has no voice for this language. Answers stay on screen.',
  privacyTitle: 'Your data',
  privacyBody: 'Everything stays on this device. Nothing is sent to any server.',
  deleteData: 'Delete my data',
  deleted: 'Your data is deleted',
  close: 'Close',
  unsaved: 'Removed from saved',
  appliedToast: 'Added to My applications',
  listen: 'Listen',
  handsFreeHint: 'Tap the mic once, then just keep talking',
  pause: 'Pause',
  paused: 'Paused. Tap the mic to talk again.',
  stillThere: 'I am listening. Take your time.',
  speakingHint: 'Tap the mic to interrupt',
  sayThings: 'You can say',
  voiceCommands: ['Next', 'Documents', 'How to apply', 'Save', 'Bye'],
}

type Strings = typeof en

const hi: Strings = {
  appName: 'योजना खोजें',
  tagline: 'बोलकर सरकारी योजनाएं खोजें',
  langLabel: 'भाषा',
  skipLink: 'मुख्य हिस्से पर जाएं',
  tabTalk: 'बात करें',
  tabSchemes: 'योजनाएं',
  tabApplied: 'मेरे आवेदन',
  speak: 'बोलिए',
  listening: 'सुन रही हूँ… बोलिए',
  stopSpeaking: 'पढ़ना रोकें',
  typeInstead: 'लिखकर बताएं',
  hideKeyboard: 'लिखना बंद करें',
  typePlaceholder: 'जैसे: मैं हरियाणा का किसान हूँ',
  send: 'भेजें',
  micUnavailable: 'इस ब्राउज़र में बोलकर बताने की सुविधा नहीं है। नीचे लिखें या कोई उदाहरण चुनें। Android पर Chrome या Edge में आवाज़ चलती है।',
  micDenied: 'माइक की अनुमति बंद है। ब्राउज़र की सेटिंग में माइक चालू करें, या नीचे लिखें।',
  noSpeech: 'कुछ सुनाई नहीं दिया। माइक दबाकर फिर बोलिए।',
  micError: 'माइक ने काम करना बंद कर दिया। फिर कोशिश करें या नीचे लिखें।',
  tryExamples: 'या कोई उदाहरण दबाकर देखिए',
  understoodTitle: 'मैंने क्या समझा',
  tapToEdit: 'बदलने के लिए किसी जानकारी को दबाएं।',
  addDetail: 'जानकारी जोड़ें',
  seeSchemes: (n: number) => `${n} योजनाएं देखें`,
  startOver: 'फिर से शुरू करें',
  skip: 'यह सवाल छोड़ें',
  callMode: 'कॉल मोड',
  you: 'आप',
  assistant: 'सहायिका',
  resultsTitle: (forWhom: string) => `${forWhom} योजनाएं`,
  likelyEligible: 'आप पात्र लगते हैं',
  checkOne: 'एक बात जांचें',
  notMatchTitle: (n: number) => `${n} योजनाएं मेल नहीं खातीं`,
  why: 'क्यों मेल खाती है',
  check: 'जांचें',
  yearlyCash: 'सालाना नकद लाभ',
  oneTimeCash: 'एक बार की राशि',
  covers: () => 'बीमा सुरक्षा',
  schemesCount: () => 'योजनाएं जिनके आप पात्र लगते हैं',
  emptyTitle: 'पहले अपने बारे में बताइए',
  emptyBody: '“बात करें” पर बोलिए। बताइए कि कहाँ रहते हैं, क्या काम करते हैं और उम्र क्या है।',
  noMatchBody: 'अभी इस सूची की कोई योजना मेल नहीं खाती। अपनी उम्र, काम या राज्य बताइए।',
  goTalk: 'बात शुरू करें',
  readAloud: 'सुनें',
  save: 'सेव करें',
  saved: 'सेव हो गया',
  share: 'WhatsApp पर भेजें',
  whatYouGet: 'क्या मिलेगा',
  whoCanGet: 'कौन ले सकता है',
  documents: 'ये कागज़ तैयार रखें',
  docsProgress: (a: number, b: number) => `${b} में से ${a} तैयार`,
  howToApply: 'आवेदन कैसे करें',
  online: 'ऑनलाइन',
  offline: 'सीधे जाकर',
  openPortal: 'सरकारी वेबसाइट खोलें',
  markApplied: 'मैंने आवेदन कर दिया',
  appliedTrack: 'आवेदन हो गया। “मेरे आवेदन” में देखें',
  back: 'योजनाओं पर वापस',
  notFound: 'यह योजना सूची में नहीं है।',
  appsTitle: 'मेरे आवेदन',
  demoNote: 'डेमो ट्रैकर। यह किसी सरकारी सिस्टम से जुड़ा नहीं है। चरण ख़ुद अपडेट करें।',
  emptyApps: 'अभी कुछ नहीं है। कोई योजना खोलें और “मैंने आवेदन कर दिया” दबाएं।',
  refLabel: 'रेफ़रेंस नंबर (वैकल्पिक)',
  refHint: 'रसीद पर लिखा नंबर',
  steps: ['आवेदन किया', 'जांच', 'मंज़ूर', 'भुगतान'],
  nextStep: (s: string) => `“${s}” पर ले जाएं`,
  done: 'सारे चरण पूरे',
  remove: 'हटाएं',
  appliedOn: (d: string) => `आवेदन की तारीख: ${d}`,
  footer: 'स्वतंत्र सहायक। आवेदन से पहले सरकारी पोर्टल पर पुष्टि करें।',
  footer2: 'आवेदन मुफ़्त है, किसी एजेंट की ज़रूरत नहीं। हम कभी आधार नंबर, OTP या बैंक की जानकारी नहीं माँगते।',
  callTitle: 'कॉल मोड',
  callIntro: 'फ़ोन कॉल की तरह, बिना हाथ लगाए। सवाल सुनिए और जवाब बोलिए। कॉल खत्म करने के लिए “बाय” बोलिए।',
  startCall: 'कॉल शुरू करें',
  endCall: 'कॉल खत्म करें',
  callSpeaking: 'बोल रही हूँ',
  callListening: 'सुन रही हूँ',
  callThinking: 'समझ रही हूँ',
  callPaused: 'रुका हुआ है। जारी रखने के लिए माइक दबाएं।',
  callEnded: 'कॉल खत्म हुई।',
  callUnsupported: 'कॉल मोड के लिए आवाज़ की सुविधा चाहिए, जो इस ब्राउज़र में नहीं है। Chrome या Edge इस्तेमाल करें।',
  savedTitle: 'सेव की गई योजनाएं',
  youSaid: 'आपने कहा',
  backHome: 'बातचीत पर वापस',
  speakSub: 'Speak',
  editTitle: 'जानकारी बदलें',
  cancel: 'रद्द करें',
  apply: 'सेव करें',
  yes: 'हाँ',
  no: 'नहीं',
  choose: 'चुनें',
  personas: ['किसान', 'बुज़ुर्ग माँ', 'प्रवासी मज़दूर', 'गर्भवती महिला'],
  settings: 'आवाज़ की सेटिंग',
  settingsTitle: 'आवाज़ और निजता',
  voiceLabel: 'आवाज़',
  voiceAuto: 'सबसे अच्छी उपलब्ध आवाज़',
  speedLabel: 'बोलने की गति',
  speedSlow: 'धीमी',
  speedNormal: 'सामान्य',
  playSample: 'नमूना सुनें',
  voiceSample: 'नमस्ते! मैं आपके जवाब ऐसे पढ़कर सुनाऊँगी।',
  noVoices: 'इस ब्राउज़र में इस भाषा की आवाज़ नहीं है। जवाब स्क्रीन पर दिखते रहेंगे।',
  privacyTitle: 'आपकी जानकारी',
  privacyBody: 'सब कुछ इसी डिवाइस में रहता है। कुछ भी किसी सर्वर पर नहीं भेजा जाता।',
  deleteData: 'मेरी जानकारी मिटाएं',
  deleted: 'आपकी जानकारी मिटा दी गई',
  close: 'बंद करें',
  unsaved: 'सेव से हटा दिया',
  appliedToast: '“मेरे आवेदन” में जोड़ दिया',
  listen: 'सुनें',
  handsFreeHint: 'माइक एक बार दबाइए, फिर बस बात करते रहिए',
  pause: 'रोकें',
  paused: 'रुकी हुई हूँ। फिर बात करने के लिए माइक दबाइए।',
  stillThere: 'मैं सुन रही हूँ, आराम से बोलिए।',
  speakingHint: 'बीच में बोलना हो तो माइक दबाइए',
  sayThings: 'आप बोल सकते हैं',
  voiceCommands: ['अगली', 'कागज़', 'आवेदन कैसे करें', 'सेव करो', 'बस'],
}

export const STRINGS: Record<Lang, Strings> = { en, hi }
export type { Strings }

// ── Examples (the four demo scenarios) ─────────────────────────────────────

export const EXAMPLES: Record<Lang, string[]> = {
  hi: [
    'मैं हरियाणा का किसान हूँ, मेरे पास दो एकड़ ज़मीन है',
    'मेरी माँ 72 साल की हैं, रोहतक हरियाणा में रहती हैं, कोई आमदनी नहीं',
    'मैं 28 साल का हूँ, बिहार से हूँ, दिल्ली में निर्माण मज़दूर हूँ, महीने के 12000 कमाता हूँ',
    'मैं पहली बार माँ बनने वाली हूँ',
  ],
  en: [
    'I am a farmer from Haryana with two acres of land',
    'Meri maa 72 saal ki hain, Rohtak, Haryana mein rehti hain, koi income nahi',
    'I am 28, a construction worker from Bihar in Delhi, earning 12,000 a month',
    'I am going to be a mother for the first time',
  ],
}

// ── Profile values as chips ────────────────────────────────────────────────

const OCCUPATION: Record<Occupation, { en: string; hi: string }> = {
  farmer: { en: 'Farmer', hi: 'किसान' },
  construction: { en: 'Construction worker', hi: 'निर्माण मज़दूर' },
  unorganised: { en: 'Daily-wage worker', hi: 'दिहाड़ी मज़दूर' },
  salaried: { en: 'Salaried job', hi: 'नौकरी' },
  student: { en: 'Student', hi: 'छात्र' },
  homemaker: { en: 'Homemaker', hi: 'गृहिणी' },
  retired: { en: 'Retired', hi: 'सेवानिवृत्त' },
}
const OCCUPATION_PLURAL: Record<Occupation, { en: string; hi: string }> = {
  farmer: { en: 'farmers', hi: 'किसान' },
  construction: { en: 'construction workers', hi: 'निर्माण मज़दूर' },
  unorganised: { en: 'unorganised workers', hi: 'असंगठित मज़दूर' },
  salaried: { en: 'salaried people', hi: 'नौकरीपेशा' },
  student: { en: 'students', hi: 'छात्र' },
  homemaker: { en: 'homemakers', hi: 'गृहिणियाँ' },
  retired: { en: 'retired people', hi: 'सेवानिवृत्त' },
}

const RELATION: Record<Relation, { en: string; hi: string; whomEn: string; whomHi: string }> = {
  self: { en: 'Myself', hi: 'ख़ुद', whomEn: 'you', whomHi: 'आप' },
  mother: { en: 'Mother', hi: 'माँ', whomEn: 'your mother', whomHi: 'आपकी माँ' },
  father: { en: 'Father', hi: 'पिता', whomEn: 'your father', whomHi: 'आपके पिता' },
  grandmother: { en: 'Grandmother', hi: 'दादी / नानी', whomEn: 'your grandmother', whomHi: 'आपकी दादी / नानी' },
  grandfather: { en: 'Grandfather', hi: 'दादा / नाना', whomEn: 'your grandfather', whomHi: 'आपके दादा / नाना' },
  wife: { en: 'Wife', hi: 'पत्नी', whomEn: 'your wife', whomHi: 'आपकी पत्नी' },
  husband: { en: 'Husband', hi: 'पति', whomEn: 'your husband', whomHi: 'आपके पति' },
}

export const OCCUPATION_OPTIONS = Object.keys(OCCUPATION) as Occupation[]
export const RELATION_OPTIONS = Object.keys(RELATION) as Relation[]
export const STATE_OPTIONS = Object.keys(STATES)

export function occupationLabel(o: Occupation, lang: Lang): string {
  return OCCUPATION[o][lang]
}
export function relationLabel(r: Relation, lang: Lang): string {
  return RELATION[r][lang]
}
export function whom(relation: Relation | undefined, lang: Lang): string {
  const r = RELATION[relation ?? 'self']
  return lang === 'hi' ? r.whomHi : r.whomEn
}
/** "आपके लिए" / "आपकी माँ के लिए" / "for you" / "for your mother". */
export function forWhom(relation: Relation | undefined, lang: Lang): string {
  const w = whom(relation, lang)
  if (lang === 'en') return `for ${w}`
  return w === 'आप' ? 'आपके लिए' : `${w} के लिए`
}
export function stateLabel(state: string, lang: Lang): string {
  return lang === 'hi' ? (STATES[state]?.hi ?? state) : state
}
function districtLabel(d: string, lang: Lang): string {
  return lang === 'hi' ? (CITIES.find((c) => c.name === d)?.hi ?? d) : d
}

const FIELD_NAMES: Record<ProfileField, { en: string; hi: string }> = {
  relation: { en: 'For', hi: 'किसके लिए' },
  state: { en: 'Lives in', hi: 'राज्य' },
  homeState: { en: 'Home state', hi: 'मूल राज्य' },
  district: { en: 'District', hi: 'ज़िला' },
  occupation: { en: 'Work', hi: 'काम' },
  age: { en: 'Age', hi: 'उम्र' },
  gender: { en: 'Gender', hi: 'लिंग' },
  landAcres: { en: 'Land', hi: 'ज़मीन' },
  ownsLand: { en: 'Own farmland', hi: 'अपनी ज़मीन' },
  monthlyIncome: { en: 'Income', hi: 'आय' },
  pregnant: { en: 'Pregnant', hi: 'गर्भवती' },
  childNumber: { en: 'Child', hi: 'बच्चा' },
  widow: { en: 'Widow', hi: 'विधवा' },
  incomeTaxPayer: { en: 'Pays income tax', hi: 'आयकर देते हैं' },
  inEpfOrEsic: { en: 'EPF or ESIC member', hi: 'EPF या ESIC सदस्य' },
  hasRationCard: { en: 'Ration card', hi: 'राशन कार्ड' },
  migrant: { en: 'Away from home state', hi: 'अपने राज्य से बाहर' },
}

export function fieldName(field: ProfileField, lang: Lang): string {
  return FIELD_NAMES[field][lang]
}

/** Order chips appear in, and which fields are shown at all. */
export const CHIP_FIELDS: ProfileField[] = [
  'relation', 'state', 'district', 'homeState', 'occupation', 'age', 'gender', 'landAcres', 'ownsLand',
  'monthlyIncome', 'pregnant', 'childNumber', 'widow', 'hasRationCard', 'inEpfOrEsic', 'incomeTaxPayer',
]

/** Human text for one profile value, e.g. "2 acres", "₹12,000 a month", "Haryana". */
export function fieldValue(field: ProfileField, profile: Partial<Profile>, lang: Lang): string | null {
  const v = profile[field]
  if (v === undefined) return null
  const yesNo = (b: boolean) => (b ? STRINGS[lang].yes : STRINGS[lang].no)
  switch (field) {
    case 'relation':
      return relationLabel(v as Relation, lang)
    case 'state':
    case 'homeState':
      return stateLabel(v as string, lang)
    case 'district':
      return districtLabel(v as string, lang)
    case 'occupation':
      return occupationLabel(v as Occupation, lang)
    case 'age':
      return lang === 'hi' ? `${v} साल` : `${v} years`
    case 'gender':
      return v === 'female' ? (lang === 'hi' ? 'महिला' : 'Woman') : lang === 'hi' ? 'पुरुष' : 'Man'
    case 'landAcres':
      return lang === 'hi' ? `${v} एकड़` : `${v} ${v === 1 ? 'acre' : 'acres'}`
    case 'monthlyIncome':
      if (v === 0) return lang === 'hi' ? 'कोई आय नहीं' : 'No income'
      return lang === 'hi' ? `${formatRupees(v as number, lang)} महीना` : `${formatRupees(v as number, lang)} a month`
    case 'childNumber': {
      const n = v as number
      if (lang === 'hi') return n === 1 ? 'पहला' : n === 2 ? 'दूसरा' : `${n}वां`
      return n === 1 ? 'First' : n === 2 ? 'Second' : `Number ${n}`
    }
    default:
      return yesNo(v as boolean)
  }
}

/** Chip text: "Age: 45 years". Boolean facts read naturally on their own ("Pregnant"). */
export function fieldChip(field: ProfileField, profile: Partial<Profile>, lang: Lang): string | null {
  const value = fieldValue(field, profile, lang)
  if (value === null) return null
  const v = profile[field]
  if (typeof v === 'boolean' && field !== 'ownsLand' && field !== 'hasRationCard') {
    return v ? fieldName(field, lang) : `${fieldName(field, lang)}: ${value}`
  }
  if (field === 'state' || field === 'occupation' || field === 'district' || field === 'gender') return value
  return `${fieldName(field, lang)}: ${value}`
}

/** Facts to show as chips, skipping ones implied by another (ownsLand when acres are known). */
export function chipFields(profile: Partial<Profile>): ProfileField[] {
  return CHIP_FIELDS.filter((f) => {
    if (profile[f] === undefined) return false
    if (f === 'ownsLand' && profile.landAcres !== undefined) return false
    if (f === 'relation' && profile.relation === 'self') return false
    return true
  })
}

// ── Rule explanations (generated from the declarative rules) ───────────────

function money(n: number, lang: Lang, per: 'month' | 'year'): string {
  const r = formatRupees(n, lang)
  if (lang === 'hi') return per === 'year' ? `${r} सालाना` : `${r} महीना`
  return per === 'year' ? `${r} a year` : `${r} a month`
}

/** Eligibility bullet, e.g. "Age 18 to 70". */
export function ruleLabel(rule: Rule, lang: Lang): string {
  if (rule.label) return rule.label[lang]
  const hi = lang === 'hi'
  const v = rule.value
  switch (rule.field) {
    case 'age':
      if (rule.op === 'between') {
        const [a, b] = v as number[]
        return hi ? `उम्र ${a} से ${b} साल` : `Age ${a} to ${b}`
      }
      return hi ? `उम्र ${v} साल या ज़्यादा` : `Age ${v} or above`
    case 'occupation': {
      const list = (v as Occupation[]).map((o) => OCCUPATION_PLURAL[o][lang])
      return hi ? `${list.join(' और ')} के लिए` : `For ${list.join(' and ')}`
    }
    case 'state':
      return hi ? `${stateLabel(v as string, lang)} के निवासी` : `Lives in ${v}`
    case 'monthlyIncome': {
      const limit = rule.display === 'year' ? money((v as number) * 12, lang, 'year') : money(v as number, lang, 'month')
      if (rule.display === 'year') return hi ? `परिवार की आय ${limit} तक` : `Family income up to ${limit}`
      return hi ? `आय ${limit} तक` : `Income up to ${limit}`
    }
    case 'ownsLand':
      return hi ? 'खेती की ज़मीन अपने नाम पर हो' : 'Owns farmland'
    case 'pregnant':
      return hi ? 'गर्भवती महिलाएं' : 'Pregnant women'
    case 'migrant':
      return hi ? 'अपने राज्य से बाहर रहने वाले' : 'Living outside your home state'
    case 'hasRationCard':
      return hi ? 'राशन कार्ड (NFSA) हो' : 'Has a ration card (NFSA)'
    case 'incomeTaxPayer':
      return hi ? 'आयकर देने वालों के लिए नहीं' : 'Not for income-tax payers'
    case 'inEpfOrEsic':
      return hi ? 'EPF या ESIC सदस्यों के लिए नहीं' : 'Not for EPF or ESIC members'
    default:
      return fieldName(rule.field, lang)
  }
}

/** Short reason a rule passed, from the person's own words: "age 45", "owns 2 acres". */
export function ruleReason(rule: Rule, profile: Profile, lang: Lang): string {
  const hi = lang === 'hi'
  switch (rule.field) {
    case 'age':
      return hi ? `उम्र ${profile.age} साल` : `age ${profile.age}`
    case 'occupation': {
      const label = occupationLabel(profile.occupation!, lang)
      return hi ? label : label.toLowerCase()
    }
    case 'state':
      return hi ? `${stateLabel(profile.state!, lang)} में रहते हैं` : `lives in ${profile.state}`
    case 'monthlyIncome':
      if (profile.monthlyIncome === 0) return hi ? 'कोई आय नहीं' : 'no income'
      return hi ? `आय ${money(profile.monthlyIncome!, lang, 'month')}` : `income ${money(profile.monthlyIncome!, lang, 'month')}`
    case 'ownsLand':
      if (profile.landAcres) return hi ? `${profile.landAcres} एकड़ ज़मीन` : `owns ${profile.landAcres} acres`
      return hi ? 'अपनी ज़मीन' : 'owns farmland'
    case 'pregnant':
      return hi ? 'गर्भवती' : 'expecting a baby'
    case 'childNumber':
      return hi ? (profile.childNumber === 1 ? 'पहला बच्चा' : 'दूसरा बच्चा') : profile.childNumber === 1 ? 'first child' : 'second child'
    case 'migrant':
      return hi
        ? `${stateLabel(profile.homeState ?? '', lang)} से, अब ${stateLabel(profile.state ?? '', lang)} में`
        : `from ${profile.homeState}, now in ${profile.state}`
    case 'hasRationCard':
      return hi ? 'राशन कार्ड है' : 'has a ration card'
    default:
      return ruleLabel(rule, lang)
  }
}

/** Why a scheme was ruled out, e.g. "Needs: age 18 to 70". */
export function ruleFailure(rule: Rule, lang: Lang): string {
  const label = ruleLabel(rule, lang)
  if (rule.role === 'exclusion') return label
  return lang === 'hi' ? `शर्त: ${label}` : `Needs: ${label.charAt(0).toLowerCase()}${label.slice(1)}`
}

export const CATEGORY_LABEL: Record<SchemeCategory, { en: string; hi: string }> = {
  farming: { en: 'Farming', hi: 'खेती' },
  crop: { en: 'Crop insurance', hi: 'फसल बीमा' },
  loan: { en: 'Loan', hi: 'लोन' },
  health: { en: 'Health', hi: 'स्वास्थ्य' },
  pension: { en: 'Pension', hi: 'पेंशन' },
  work: { en: 'Work', hi: 'रोज़गार' },
  insurance: { en: 'Insurance', hi: 'बीमा' },
  mother: { en: 'Mother and child', hi: 'माँ और बच्चा' },
  food: { en: 'Ration', hi: 'राशन' },
}

// ── Bot replies ────────────────────────────────────────────────────────────
//
// Written to be heard, not read: short sentences, one question at a time,
// everyday Hindi, and a little variety so it never sounds like a form.

/** A stable pick from a few phrasings, so a reply reads the same after a re-render. */
function vary(seed: string, options: string[]): string {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0
  return options[Math.abs(h) % options.length]
}

function joinList(items: string[], lang: Lang): string {
  if (items.length <= 1) return items.join('')
  return `${items.slice(0, -1).join(', ')} ${lang === 'hi' ? 'और' : 'and'} ${items[items.length - 1]}`
}

const stripEnd = (s: string) => s.trim().replace(/[.।]+$/, '')

export function greeting(lang: Lang): string {
  return greetingParts(lang).join(' ')
}

/** The greeting as a headline and the rest, for the first-visit hero. Together they equal greeting(). */
export function greetingParts(lang: Lang): [string, string] {
  return lang === 'hi'
    ? ['नमस्ते! मैं सहायिका हूँ।', 'मैं आपके लिए सरकारी योजनाएं ढूँढ दूँगी। बताइए, आप कहाँ से हैं और क्या काम करते हैं?']
    : ['Namaste! I am Sahayika.', 'I will help you find government schemes. Tell me, where are you from and what work do you do?']
}

export function questionText(field: AskField, relation: Relation | undefined, lang: Lang): string {
  const self = !relation || relation === 'self'
  const w = whom(relation, lang)
  if (lang === 'hi') {
    switch (field) {
      case 'age':
        return self ? 'आपकी उम्र कितनी है?' : `${w} की उम्र कितनी है?`
      case 'ownsLand':
        return self ? 'क्या खेती की ज़मीन आपके अपने नाम पर है?' : `क्या खेती की ज़मीन ${w} के नाम पर है?`
      case 'monthlyIncome':
        return 'घर की कुल कमाई महीने में लगभग कितनी है?'
    }
  }
  switch (field) {
    case 'age':
      return self ? 'How old are you?' : `How old is ${w}?`
    case 'ownsLand':
      return self ? 'Is the farmland in your own name?' : `Is the farmland in ${w}’s name?`
    case 'monthlyIncome':
      return 'Roughly how much does the household earn in a month?'
  }
}

const OCC_SPOKEN: Record<Occupation, { en: string; hi: string }> = {
  farmer: { en: 'a farmer', hi: 'किसान' },
  construction: { en: 'a construction worker', hi: 'निर्माण मज़दूर' },
  unorganised: { en: 'a daily-wage worker', hi: 'दिहाड़ी मज़दूर' },
  salaried: { en: 'in a salaried job', hi: 'नौकरी में' },
  student: { en: 'a student', hi: 'छात्र' },
  homemaker: { en: 'a homemaker', hi: 'गृहिणी' },
  retired: { en: 'retired', hi: 'रिटायर' },
}

/** What we just learned, as spoken fragments: "a farmer in Haryana", "2 acres of land". */
function spokenFacts(p: Partial<Profile>, lang: Lang): string[] {
  const hi = lang === 'hi'
  const out: string[] = []
  const place = p.state ? `${p.district ? `${districtLabel(p.district, lang)}, ` : ''}${stateLabel(p.state, lang)}` : null
  const from = p.homeState && p.homeState !== p.state ? stateLabel(p.homeState, lang) : null
  if (from) out.push(hi ? `${from} से` : `from ${from}`)
  if (p.occupation && place) out.push(hi ? `${place} में ${OCC_SPOKEN[p.occupation].hi}` : `${OCC_SPOKEN[p.occupation].en} in ${place}`)
  else if (p.occupation) out.push(OCC_SPOKEN[p.occupation][lang])
  else if (place) out.push(hi ? `${place} में` : `in ${place}`)
  if (p.age !== undefined) out.push(hi ? `${p.age} साल` : `${p.age} years old`)
  if (p.landAcres !== undefined) out.push(hi ? `${p.landAcres} एकड़ ज़मीन` : `${p.landAcres} ${p.landAcres === 1 ? 'acre' : 'acres'} of land`)
  else if (p.ownsLand !== undefined) out.push(hi ? (p.ownsLand ? 'ज़मीन अपने नाम पर' : 'अपनी ज़मीन नहीं') : p.ownsLand ? 'land in their own name' : 'no land of their own')
  if (p.monthlyIncome !== undefined) {
    const r = formatRupees(p.monthlyIncome, lang)
    out.push(p.monthlyIncome === 0 ? (hi ? 'कोई कमाई नहीं' : 'no income') : hi ? `महीने में करीब ${r}` : `earning about ${r} a month`)
  }
  if (p.pregnant) {
    const first = p.childNumber === 1
    out.push(hi ? (first ? 'पहली बार माँ बनने वाली' : 'माँ बनने वाली') : first ? 'expecting a first baby' : 'expecting a baby')
  }
  if (p.widow) out.push(hi ? 'विधवा' : 'widowed')
  if (p.hasRationCard !== undefined) out.push(hi ? (p.hasRationCard ? 'राशन कार्ड है' : 'राशन कार्ड नहीं') : p.hasRationCard ? 'with a ration card' : 'no ration card')
  if (p.inEpfOrEsic) out.push(hi ? 'PF या ESIC में' : 'in PF or ESIC')
  if (p.incomeTaxPayer !== undefined) out.push(hi ? (p.incomeTaxPayer ? 'इनकम टैक्स देते हैं' : 'इनकम टैक्स नहीं देते') : p.incomeTaxPayer ? 'paying income tax' : 'not paying income tax')
  return out
}

/** "Got it: a farmer in Haryana and 2 acres of land." Short when it answers a question. */
function acknowledge(reply: BotReply, lang: Lang, seed: string): string | null {
  const facts = spokenFacts(reply.learned ?? {}, lang)
  const hi = lang === 'hi'
  if (reply.answered) {
    const ok = vary(seed, hi ? ['ठीक है', 'अच्छा', 'जी'] : ['Okay', 'Got it', 'Right'])
    return facts.length ? `${ok}, ${joinList(facts, lang)}${hi ? '।' : '.'}` : `${ok}.`
  }
  if (!facts.length) return null
  const subject = reply.relation && reply.relation !== 'self' ? whom(reply.relation, lang) : null
  if (hi) {
    const ok = vary(seed, ['अच्छा, समझ गई', 'ठीक है, समझ गई', 'जी, समझ गई'])
    return `${ok}। ${subject ? `${subject}: ` : ''}${joinList(facts, lang)}।`
  }
  const ok = vary(seed, ['Got it', 'Okay, I understand', 'Alright'])
  return `${ok}: ${subject ? `${subject}, ` : ''}${joinList(facts, lang)}.`
}

function names(ids: string[], lang: Lang): string {
  return joinList(ids.map((id) => getScheme(id)?.shortName[lang]).filter(Boolean) as string[], lang)
}

/** "Good news! I found 5 schemes for you: …". Shared by the chat and the Results screen. */
export function resultsText(eligible: string[], check: string[], relation: Relation | undefined, lang: Lang, seed = ''): string {
  const hi = lang === 'hi'
  const w = whom(relation, lang)
  const out: string[] = []
  if (eligible.length) {
    const good = vary(seed, hi ? ['अच्छी खबर!', 'बढ़िया!'] : ['Good news!', 'Great!'])
    out.push(hi
      ? `${good} ${forWhom(relation, lang)} ${eligible.length} ${eligible.length === 1 ? 'योजना मिल रही है' : 'योजनाएं मिल रही हैं'}: ${names(eligible, lang)}।`
      : `${good} I found ${eligible.length} ${eligible.length === 1 ? 'scheme' : 'schemes'} for ${w}: ${names(eligible, lang)}.`)
  }
  if (check.length) {
    out.push(eligible.length
      ? hi ? `${check.length} और में बस एक बात पक्की करनी है।` : `${check.length} more ${check.length === 1 ? 'needs' : 'need'} just one thing checked.`
      : hi ? `${check.length} योजनाओं में बस एक बात पक्की करनी है: ${names(check, lang)}।` : `${check.length} ${check.length === 1 ? 'scheme needs' : 'schemes need'} just one thing checked: ${names(check, lang)}.`)
  }
  if (!eligible.length && !check.length) {
    out.push(hi
      ? 'अभी मेरी सूची में कोई योजना फ़िट नहीं हो रही। अपनी उम्र, काम या राज्य बताइए, मैं फिर से देखती हूँ।'
      : 'Nothing in my list fits yet. Tell me your age, your work or your state and I will look again.')
  }
  return out.join(' ')
}

const ORD_HI = ['पहली', 'दूसरी', 'तीसरी', 'चौथी', 'पाँचवीं', 'छठी', 'सातवीं', 'आठवीं', 'नौवीं', 'दसवीं']
const ORD_EN = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth']

/** One scheme, read out: what you get, the papers, or where to apply. */
function schemeText(talk: SchemeTalk, lang: Lang): string {
  const s = getScheme(talk.id)
  if (!s) return ''
  const hi = lang === 'hi'
  const name = s.shortName[lang]
  const nextOffer = talk.index + 1 < talk.total
    ? hi ? 'अगली योजना सुनेंगे?' : 'Shall I tell you about the next one?'
    : hi ? 'यह आख़िरी योजना थी। कुछ और पूछना हो तो बोलिए, या “बस” कहिए।' : 'That was the last one. Ask me anything else, or say “bye”.'

  switch (talk.part) {
    case 'summary': {
      const ord = hi ? (ORD_HI[talk.index] ?? `${talk.index + 1}वीं`) : (ORD_EN[talk.index] ?? `number ${talk.index + 1}`)
      const out = [hi ? `${ord} योजना है ${name}। ${stripEnd(s.benefit.hi)}।` : `The ${ord} one is ${name}. ${stripEnd(s.benefit.en)}.`]
      const confirm = s.rules.filter((r) => talk.confirm?.includes(r.field)).map((r) => ruleLabel(r, lang))
      if (confirm.length) {
        out.push(hi ? `बस यह पक्का करना होगा: ${joinList(confirm, lang)}।` : `Just confirm this: ${joinList(confirm, lang).toLowerCase()}.`)
      }
      out.push(hi ? 'इसके कागज़ों के बारे में बताऊँ?' : 'Shall I tell you the documents you need?')
      return out.join(' ')
    }
    case 'documents': {
      const docs = s.documents.map((d) => d[lang])
      return hi
        ? `${name} के लिए ये कागज़ तैयार रखिए: ${joinList(docs, lang)}। आवेदन कैसे करना है, बताऊँ?`
        : `For ${name}, keep these ready: ${joinList(docs, lang)}. Shall I tell you how to apply?`
    }
    case 'apply': {
      const host = new URL(s.apply.url).hostname.replace(/^www\./, '')
      return hi
        ? `आवेदन ऑनलाइन ${host} पर कर सकते हैं, या सीधे यहाँ जाकर: ${stripEnd(s.apply.offline.hi)}। आवेदन मुफ़्त है, किसी एजेंट को पैसे मत दीजिए। ${nextOffer}`
        : `You can apply online at ${host}, or in person at: ${stripEnd(s.apply.offline.en)}. Applying is free, so never pay an agent. ${nextOffer}`
    }
    case 'saved':
      return hi ? `${name} सेव कर दी। यह “योजनाएं” में मिल जाएगी। ${nextOffer}` : `Saved ${name}. You will find it under Schemes. ${nextOffer}`
  }
}

/** Render a structured reply as one message, in the chosen language. */
export function renderReply(reply: BotReply, lang: Lang): string {
  const hi = lang === 'hi'
  const out: string[] = []
  const seed = JSON.stringify(reply)

  if (reply.privacy) {
    out.push(hi
      ? 'कृपया आधार नंबर, OTP या बैंक की जानकारी न बताएं। उसकी कोई ज़रूरत नहीं है और हमने उसे सेव नहीं किया।'
      : 'Please do not share your Aadhaar number, OTP or bank details. They are not needed and were not saved.')
  }
  if (reply.bye) {
    out.push(hi
      ? 'धन्यवाद! आपकी योजनाएं “योजनाएं” में सेव हैं। जब चाहें फिर बात कीजिए। नमस्ते!'
      : 'Thank you! Your schemes are kept under Schemes. Talk to me any time. Goodbye!')
  }
  if (reply.restart) {
    out.push(hi
      ? 'ठीक है, नए सिरे से शुरू करते हैं। किसके लिए योजना देखनी है, अपने लिए या परिवार में किसी के लिए?'
      : 'Sure, let us start fresh. Who are we looking for: you, or someone in your family?')
  }
  if (reply.switchLang) {
    out.push(hi ? 'ठीक है, अब मैं हिंदी में बात करूँगी।' : 'Sure, I will speak in English now.')
    if (!reply.question) out.push(hi ? 'बताइए, मैं आपकी क्या मदद करूँ?' : 'Tell me, how can I help?')
  }
  if (reply.repeat) out.push(hi ? 'ज़रूर, फिर से बताती हूँ।' : 'Sure, here it is again.')
  if (reply.show) out.push(hi ? 'ये रहीं सारी योजनाएं, स्क्रीन पर देखिए।' : 'Here are all the schemes on the screen.')
  if (reply.newPerson) out.push(hi ? `ठीक है, अब ${forWhom(reply.relation, lang)} देखते हैं।` : `Okay, now let us look for ${whom(reply.relation, lang)}.`)
  if (reply.didntCatch) {
    out.push(vary(seed, hi ? ['माफ़ कीजिए, यह ठीक से समझ नहीं पाई।', 'माफ़ कीजिए, यह पकड़ नहीं पाई।'] : ['Sorry, I did not quite catch that.', 'Sorry, I missed that.']))
  }

  const ack = acknowledge(reply, lang, seed)
  if (ack) out.push(ack)

  if (reply.notUnderstood) {
    out.push(vary(seed, hi ? ['माफ़ कीजिए, यह समझ नहीं पाई।', 'हम्म, यह मैं समझ नहीं पाई।'] : ['Sorry, I did not understand that.', 'Hmm, I did not get that.']))
    out.push(reply.hint === 'tour'
      ? hi ? 'आप बोल सकते हैं: “अगली”, “कागज़”, “आवेदन कैसे करें”, “सेव करो” या “बस”।' : 'You can say: “next”, “documents”, “how to apply”, “save” or “bye”.'
      : hi ? 'ऐसे बोलकर देखिए: “मैं बिहार से हूँ, मज़दूरी करता हूँ”।' : 'Try saying something like: “I am a farmer from Bihar”.')
  }

  if (reply.question) {
    const lead = reply.learned && !reply.answered ? vary(`${seed}q`, hi ? ['बस एक बात और।', 'एक बात और बताइए।'] : ['Just one more thing.', 'One more question.']) : ''
    out.push(`${lead} ${questionText(reply.question, reply.relation, lang)}`.trim())
  }

  if (reply.results) {
    const { eligible, check } = reply.results
    out.push(resultsText(eligible, check, reply.relation, lang, seed))
    if (eligible.length + check.length) out.push(hi ? 'पहली योजना के बारे में बताऊँ?' : 'Shall I tell you about the first one?')
  }

  if (reply.scheme) out.push(schemeText(reply.scheme, lang))
  if (reply.tourEnd) {
    out.push(hi
      ? 'बस, ये सारी योजनाएं थीं। किसी और के लिए देखना हो तो बताइए, या “बस” बोलकर बात खत्म कीजिए।'
      : 'That is all of them. Tell me about someone else to search again, or say “bye” to finish.')
  }
  if (reply.declined) {
    out.push(hi
      ? 'ठीक है। सारी योजनाएं स्क्रीन पर हैं। कुछ और पूछना हो तो बोलिए, या “बस” कहिए।'
      : 'Okay. All the schemes are on the screen. Ask me anything else, or say “bye”.')
  }
  return out.join(' ')
}

/** A plain-text summary for WhatsApp sharing. Only seeded data, never personal details. */
export function shareText(schemeId: string, lang: Lang): string {
  const s = getScheme(schemeId)
  if (!s) return ''
  const hi = lang === 'hi'
  return [
    `${s.title[lang]} (${s.officialName})`,
    s.benefit[lang],
    `${hi ? 'कागज़' : 'Documents'}: ${s.documents.map((d) => d[lang]).join(', ')}`,
    `${hi ? 'आवेदन' : 'Apply'}: ${s.apply.url}`,
    hi ? 'आवेदन मुफ़्त है। किसी को OTP या आधार नंबर न दें।' : 'Applying is free. Never share your OTP or Aadhaar number.',
  ].join('\n')
}
