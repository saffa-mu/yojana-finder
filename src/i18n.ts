/**
 * Every word the interface shows or speaks, in Hindi and English.
 * Plain words over official jargon; the official scheme name is shown
 * once, under the plain title, so people can match it on a portal.
 */
import type { BotReply, AskField } from './engine/conversation'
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
  listening: 'Listening… tap to stop',
  stopSpeaking: 'Stop reading',
  typeInstead: 'Type instead',
  hideKeyboard: 'Hide typing',
  typePlaceholder: 'For example: I am a farmer from Haryana',
  send: 'Send',
  micUnavailable: 'Voice input does not work in this browser. Type below or tap an example. Chrome or Edge on Android support voice.',
  micDenied: 'The microphone is blocked. Allow it in your browser settings, or type below.',
  noSpeech: 'I did not hear anything. Tap the mic and speak again.',
  micError: 'The microphone stopped working. Try again or type below.',
  tryExamples: 'Tap an example, or press the mic and speak',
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
  callBye: 'Thank you. Your schemes are saved on the Schemes screen. Goodbye!',
  savedTitle: 'Saved schemes',
  youSaid: 'You said',
  backHome: 'Back to talk',
  speakSub: 'Speak',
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
  aboutHeadline: 'Speak once. Find the government schemes that fit you.',
  aboutBody:
    'For farmers, elders, women and workers who find government portals hard. Say who you are in Hindi or English; Yojana Finder explains which schemes fit, why, what you get and where to apply.',
  aboutSteps: [
    ['Speak', 'Describe yourself or a family member, like talking to a neighbour.'],
    ['Check', 'See what was understood and fix anything with one tap.'],
    ['Apply', 'Get each scheme with the reason, the documents and where to apply.'],
  ],
  aboutBadges: ['No login', 'No API keys', 'Hindi and English', 'Data stays on your device', 'Works offline'],
  aboutTip: 'Try it on the right: tap an example story, or press the mic and speak.',
  sourceCode: 'Source code on GitHub',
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
  listening: 'सुन रहे हैं… रोकने के लिए दबाएं',
  stopSpeaking: 'पढ़ना रोकें',
  typeInstead: 'लिखकर बताएं',
  hideKeyboard: 'लिखना बंद करें',
  typePlaceholder: 'जैसे: मैं हरियाणा का किसान हूँ',
  send: 'भेजें',
  micUnavailable: 'इस ब्राउज़र में बोलकर बताने की सुविधा नहीं है। नीचे लिखें या कोई उदाहरण चुनें। Android पर Chrome या Edge में आवाज़ चलती है।',
  micDenied: 'माइक की अनुमति बंद है। ब्राउज़र की सेटिंग में माइक चालू करें, या नीचे लिखें।',
  noSpeech: 'कुछ सुनाई नहीं दिया। माइक दबाकर फिर बोलिए।',
  micError: 'माइक ने काम करना बंद कर दिया। फिर कोशिश करें या नीचे लिखें।',
  tryExamples: 'कोई उदाहरण दबाएं, या माइक दबाकर बोलिए',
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
  callSpeaking: 'बोल रहे हैं',
  callListening: 'सुन रहे हैं',
  callThinking: 'समझ रहे हैं',
  callPaused: 'रुका हुआ है। जारी रखने के लिए माइक दबाएं।',
  callEnded: 'कॉल खत्म हुई।',
  callUnsupported: 'कॉल मोड के लिए आवाज़ की सुविधा चाहिए, जो इस ब्राउज़र में नहीं है। Chrome या Edge इस्तेमाल करें।',
  callBye: 'धन्यवाद। आपकी योजनाएं “योजनाएं” स्क्रीन पर सेव हैं। नमस्ते!',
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
  aboutHeadline: 'एक बार बोलिए, अपने लिए सही सरकारी योजनाएं पाइए।',
  aboutBody:
    'उन किसानों, बुज़ुर्गों, महिलाओं और मज़दूरों के लिए जिन्हें सरकारी पोर्टल मुश्किल लगते हैं। हिंदी या अंग्रेज़ी में बताइए कि आप कौन हैं; योजना खोजें बताएगा कि कौन सी योजनाएं मिल सकती हैं, क्यों, क्या मिलेगा और कहाँ आवेदन करें।',
  aboutSteps: [
    ['बोलिए', 'अपने या परिवार के किसी सदस्य के बारे में, पड़ोसी से बात करने की तरह बताइए।'],
    ['जांचिए', 'देखिए क्या समझा गया, और कुछ गलत हो तो एक बार दबाकर ठीक कीजिए।'],
    ['आवेदन कीजिए', 'हर योजना के साथ कारण, कागज़ और आवेदन की जगह पाइए।'],
  ],
  aboutBadges: ['कोई लॉगिन नहीं', 'कोई API key नहीं', 'हिंदी और अंग्रेज़ी', 'जानकारी आपके डिवाइस में', 'बिना इंटरनेट भी चले'],
  aboutTip: 'दाईं ओर आज़माइए: कोई उदाहरण दबाएं, या माइक दबाकर बोलिए।',
  sourceCode: 'GitHub पर सोर्स कोड',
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

export function greeting(lang: Lang): string {
  return lang === 'hi'
    ? 'नमस्ते! मैं आपकी योजना सहायिका हूँ। अपने या परिवार के किसी सदस्य के बारे में बताइए: कहाँ रहते हैं, क्या काम करते हैं और उम्र क्या है। मैं आपके लिए सही योजनाएं ढूँढ दूँगी।'
    : 'Namaste! I am Sahayika, your scheme helper. Tell me about yourself or a family member: where you live, what work you do and your age. I will find the schemes that fit.'
}

export function questionText(field: AskField, relation: Relation | undefined, lang: Lang): string {
  const self = !relation || relation === 'self'
  const w = whom(relation, lang)
  if (lang === 'hi') {
    switch (field) {
      case 'age':
        return self ? 'आपकी उम्र कितनी है?' : `${w} की उम्र कितनी है?`
      case 'ownsLand':
        return self ? 'क्या आपके नाम पर खेती की ज़मीन है?' : `क्या ${w} के नाम पर खेती की ज़मीन है?`
      case 'monthlyIncome':
        return 'परिवार की महीने की कमाई कितनी है?'
    }
  }
  switch (field) {
    case 'age':
      return self ? 'How old are you?' : `How old is ${w}?`
    case 'ownsLand':
      return self ? 'Do you own farmland in your name?' : `Does ${w} own farmland?`
    case 'monthlyIncome':
      return 'How much does the family earn in a month?'
  }
}

function names(ids: string[], lang: Lang): string {
  const list = ids.map((id) => getScheme(id)?.shortName[lang]).filter(Boolean) as string[]
  if (list.length <= 1) return list.join('')
  const last = list.pop()
  return `${list.join(', ')} ${lang === 'hi' ? 'और' : 'and'} ${last}`
}

/** Render a structured reply as one message, in the chosen language. */
export function renderReply(reply: BotReply, lang: Lang): string {
  const hi = lang === 'hi'
  const out: string[] = []
  const w = whom(reply.relation, lang)

  if (reply.privacy) {
    out.push(hi
      ? 'कृपया आधार नंबर, OTP या बैंक की जानकारी न बताएं। उसकी कोई ज़रूरत नहीं है और हमने उसे सेव नहीं किया।'
      : 'Please do not share your Aadhaar number, OTP or bank details. They are not needed and were not saved.')
  }
  if (reply.newPerson) out.push(hi ? `ठीक है, अब ${forWhom(reply.relation, lang)} देखते हैं।` : `Okay, now looking for ${w}.`)
  if (reply.didntCatch) out.push(hi ? 'माफ़ कीजिए, यह समझ नहीं आया।' : 'Sorry, I did not catch that.')
  if (reply.learned) {
    const chips = chipFields(reply.learned)
      .map((f) => fieldChip(f, reply.learned!, lang))
      .filter(Boolean)
    if (chips.length) out.push(hi ? `मैंने समझा: ${chips.join(', ')}।` : `I understood: ${chips.join(', ')}.`)
  }
  if (reply.notUnderstood) {
    out.push(hi
      ? `मुझे कोई नई जानकारी समझ नहीं आई। ऐसे बोलकर देखें: “${EXAMPLES.hi[0]}”।`
      : `I did not catch any details. Try saying: “${EXAMPLES.en[0]}”.`)
  }
  if (reply.question) out.push(questionText(reply.question, reply.relation, lang))
  if (reply.results) {
    const { eligible, check } = reply.results
    if (eligible.length) {
      out.push(hi
        ? `${forWhom(reply.relation, lang)} ${eligible.length} योजनाएं मिलीं: ${names(eligible, lang)}।`
        : `I found ${eligible.length} ${eligible.length === 1 ? 'scheme' : 'schemes'} for ${w}: ${names(eligible, lang)}.`)
    }
    if (check.length) {
      out.push(hi
        ? `${check.length} और योजनाओं में एक बात जांचनी है।`
        : `${check.length} more ${check.length === 1 ? 'needs' : 'need'} one thing checked.`)
    }
    if (eligible.length || check.length) {
      out.push(hi ? 'पूरी जानकारी के लिए “योजनाएं देखें” दबाएं।' : 'Tap “See schemes” for the details.')
    } else {
      out.push(STRINGS[lang].noMatchBody)
    }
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
