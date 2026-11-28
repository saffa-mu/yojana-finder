/**
 * Words people actually say, in Devanagari, Hinglish and English.
 * Spelling can be natural here: every phrase is normalised before matching.
 */
import type { Occupation, Relation } from '../data/types'

/** Canonical state name → spoken variants. Canonical names are what rules compare against. */
export const STATES: Record<string, { hi: string; say: string[] }> = {
  'Andhra Pradesh': { hi: 'आंध्र प्रदेश', say: ['andhra pradesh', 'andhra', 'आंध्र प्रदेश', 'आंध्र'] },
  'Assam': { hi: 'असम', say: ['assam', 'असम'] },
  'Bihar': { hi: 'बिहार', say: ['bihar', 'bihaar', 'बिहार'] },
  'Chhattisgarh': { hi: 'छत्तीसगढ़', say: ['chhattisgarh', 'chattisgarh', 'छत्तीसगढ़'] },
  'Delhi': { hi: 'दिल्ली', say: ['delhi', 'new delhi', 'dilli', 'दिल्ली', 'नई दिल्ली'] },
  'Goa': { hi: 'गोवा', say: ['goa', 'गोवा'] },
  'Gujarat': { hi: 'गुजरात', say: ['gujarat', 'gujrat', 'गुजरात'] },
  'Haryana': { hi: 'हरियाणा', say: ['haryana', 'hariyana', 'हरियाणा', 'हरियाना'] },
  'Himachal Pradesh': { hi: 'हिमाचल प्रदेश', say: ['himachal pradesh', 'himachal', 'हिमाचल प्रदेश', 'हिमाचल'] },
  'Jharkhand': { hi: 'झारखंड', say: ['jharkhand', 'झारखंड', 'झारखण्ड'] },
  'Jammu and Kashmir': { hi: 'जम्मू और कश्मीर', say: ['jammu and kashmir', 'jammu kashmir', 'kashmir', 'जम्मू कश्मीर', 'कश्मीर'] },
  'Karnataka': { hi: 'कर्नाटक', say: ['karnataka', 'कर्नाटक'] },
  'Kerala': { hi: 'केरल', say: ['kerala', 'केरल'] },
  'Madhya Pradesh': { hi: 'मध्य प्रदेश', say: ['madhya pradesh', 'mp', 'मध्य प्रदेश', 'एमपी'] },
  'Maharashtra': { hi: 'महाराष्ट्र', say: ['maharashtra', 'महाराष्ट्र'] },
  'Odisha': { hi: 'ओडिशा', say: ['odisha', 'orissa', 'ओडिशा', 'उड़ीसा'] },
  'Punjab': { hi: 'पंजाब', say: ['punjab', 'panjab', 'पंजाब'] },
  'Rajasthan': { hi: 'राजस्थान', say: ['rajasthan', 'राजस्थान'] },
  'Tamil Nadu': { hi: 'तमिलनाडु', say: ['tamil nadu', 'tamilnadu', 'तमिलनाडु', 'तमिल नाडु'] },
  'Telangana': { hi: 'तेलंगाना', say: ['telangana', 'तेलंगाना'] },
  'Uttar Pradesh': { hi: 'उत्तर प्रदेश', say: ['uttar pradesh', 'उत्तर प्रदेश', 'यूपी'] },
  'Uttarakhand': { hi: 'उत्तराखंड', say: ['uttarakhand', 'uttaranchal', 'उत्तराखंड', 'उत्तराखण्ड'] },
  'West Bengal': { hi: 'पश्चिम बंगाल', say: ['west bengal', 'bengal', 'पश्चिम बंगाल', 'बंगाल'] },
}

/** Districts and big cities people name instead of their state. */
export const CITIES: Array<{ name: string; hi: string; state: string; say: string[] }> = [
  { name: 'Rohtak', hi: 'रोहतक', state: 'Haryana', say: ['rohtak', 'रोहतक'] },
  { name: 'Hisar', hi: 'हिसार', state: 'Haryana', say: ['hisar', 'hissar', 'हिसार'] },
  { name: 'Karnal', hi: 'करनाल', state: 'Haryana', say: ['karnal', 'करनाल'] },
  { name: 'Panipat', hi: 'पानीपत', state: 'Haryana', say: ['panipat', 'पानीपत'] },
  { name: 'Sonipat', hi: 'सोनीपत', state: 'Haryana', say: ['sonipat', 'सोनीपत'] },
  { name: 'Jind', hi: 'जींद', state: 'Haryana', say: ['jind', 'जींद'] },
  { name: 'Gurugram', hi: 'गुरुग्राम', state: 'Haryana', say: ['gurugram', 'gurgaon', 'गुरुग्राम', 'गुड़गांव'] },
  { name: 'Faridabad', hi: 'फरीदाबाद', state: 'Haryana', say: ['faridabad', 'फरीदाबाद'] },
  { name: 'Patna', hi: 'पटना', state: 'Bihar', say: ['patna', 'पटना'] },
  { name: 'Muzaffarpur', hi: 'मुज़फ़्फ़रपुर', state: 'Bihar', say: ['muzaffarpur', 'मुजफ्फरपुर'] },
  { name: 'Darbhanga', hi: 'दरभंगा', state: 'Bihar', say: ['darbhanga', 'दरभंगा'] },
  { name: 'Lucknow', hi: 'लखनऊ', state: 'Uttar Pradesh', say: ['lucknow', 'लखनऊ'] },
  { name: 'Varanasi', hi: 'वाराणसी', state: 'Uttar Pradesh', say: ['varanasi', 'banaras', 'वाराणसी', 'बनारस'] },
  { name: 'Kanpur', hi: 'कानपुर', state: 'Uttar Pradesh', say: ['kanpur', 'कानपुर'] },
  { name: 'Jaipur', hi: 'जयपुर', state: 'Rajasthan', say: ['jaipur', 'जयपुर'] },
  { name: 'Mumbai', hi: 'मुंबई', state: 'Maharashtra', say: ['mumbai', 'bombay', 'मुंबई'] },
  { name: 'Pune', hi: 'पुणे', state: 'Maharashtra', say: ['pune', 'पुणे'] },
  { name: 'Bhopal', hi: 'भोपाल', state: 'Madhya Pradesh', say: ['bhopal', 'भोपाल'] },
  { name: 'Indore', hi: 'इंदौर', state: 'Madhya Pradesh', say: ['indore', 'इंदौर'] },
  { name: 'Ludhiana', hi: 'लुधियाना', state: 'Punjab', say: ['ludhiana', 'लुधियाना'] },
  { name: 'Kolkata', hi: 'कोलकाता', state: 'West Bengal', say: ['kolkata', 'calcutta', 'कोलकाता'] },
  { name: 'Ranchi', hi: 'रांची', state: 'Jharkhand', say: ['ranchi', 'रांची'] },
  { name: 'Bengaluru', hi: 'बेंगलुरु', state: 'Karnataka', say: ['bengaluru', 'bangalore', 'बेंगलुरु', 'बैंगलोर'] },
  { name: 'Hyderabad', hi: 'हैदराबाद', state: 'Telangana', say: ['hyderabad', 'हैदराबाद'] },
  { name: 'Ahmedabad', hi: 'अहमदाबाद', state: 'Gujarat', say: ['ahmedabad', 'अहमदाबाद'] },
  { name: 'Surat', hi: 'सूरत', state: 'Gujarat', say: ['surat', 'सूरत'] },
]

/** Checked in this order: the first group that matches wins (farm labour before farmer). */
export const OCCUPATIONS: Array<{ value: Occupation; say: string[] }> = [
  {
    value: 'unorganised',
    say: ['khet mazdoor', 'khet majdoor', 'farm labourer', 'farm worker', 'agricultural labourer', 'खेत मज़दूर', 'खेतिहर मज़दूर'],
  },
  {
    value: 'construction',
    say: [
      'construction worker', 'construction', 'building site', 'mason', 'raj mistri', 'rajmistri', 'mistri',
      'beldar', 'निर्माण मज़दूर', 'निर्माण', 'राजमिस्त्री', 'राज मिस्त्री', 'मिस्त्री', 'बेलदार',
    ],
  },
  {
    value: 'unorganised',
    say: [
      'mazdoor', 'majdoor', 'mazdoori', 'labourer', 'laborer', 'labour', 'daily wage', 'dihadi', 'diharhi',
      'domestic worker', 'maid', 'kaamwali', 'driver', 'rickshaw', 'auto driver', 'street vendor', 'vendor',
      'rehri', 'rehdi', 'thela', 'hawker', 'plumber', 'electrician', 'carpenter', 'tailor', 'darzi', 'cobbler',
      'delivery boy', 'delivery partner', 'gig worker', 'weaver', 'unorganised worker', 'unorganized worker',
      'मज़दूर', 'मजदूर', 'मज़दूरी', 'दिहाड़ी', 'घरेलू कामगार', 'ड्राइवर', 'रिक्शा', 'ठेला', 'रेहड़ी', 'फेरीवाला',
      'दर्जी', 'बढ़ई', 'बुनकर', 'असंगठित',
    ],
  },
  {
    value: 'farmer',
    say: ['farmer', 'farming', 'kisan', 'kisaan', 'kheti', 'krishak', 'किसान', 'खेती', 'कृषक', 'किसानी'],
  },
  { value: 'student', say: ['student', 'college', 'vidyarthi', 'chhatra', 'छात्र', 'छात्रा', 'विद्यार्थी'] },
  { value: 'homemaker', say: ['housewife', 'homemaker', 'grihini', 'गृहिणी', 'घर संभालती'] },
  { value: 'retired', say: ['retired', 'retire', 'सेवानिवृत्त', 'रिटायर'] },
  {
    value: 'salaried',
    say: ['government job', 'sarkari naukri', 'private job', 'naukri', 'salaried', 'office job', 'सरकारी नौकरी', 'नौकरी'],
  },
]

/** "Meri maa…": the person is speaking for a family member. */
export const RELATIONS: Array<{ value: Relation; say: string[] }> = [
  { value: 'mother', say: ['meri maa', 'meri mummy', 'meri mata', 'meri amma', 'my mother', 'my mom', 'my mum', 'मेरी मां', 'मेरी माता', 'मेरी मम्मी', 'मेरी अम्मा'] },
  { value: 'father', say: ['mere pita', 'mere papa', 'mere pitaji', 'mere bapu', 'my father', 'my dad', 'मेरे पिता', 'मेरे पापा', 'मेरे पिताजी', 'मेरे बापू'] },
  { value: 'grandmother', say: ['meri dadi', 'meri nani', 'my grandmother', 'my grandma', 'मेरी दादी', 'मेरी नानी'] },
  { value: 'grandfather', say: ['mere dada', 'mere nana', 'my grandfather', 'my grandpa', 'मेरे दादा', 'मेरे नाना'] },
  { value: 'wife', say: ['meri patni', 'meri biwi', 'my wife', 'मेरी पत्नी', 'मेरी बीवी'] },
  { value: 'husband', say: ['mere pati', 'my husband', 'मेरे पति'] },
]

export const FEMALE_WORDS = ['woman', 'female', 'lady', 'girl', 'mahila', 'aurat', 'महिला', 'औरत', 'स्त्री', 'लड़की']
export const MALE_WORDS = ['man', 'male', 'purush', 'आदमी', 'पुरुष', 'लड़का']

export const PREGNANT_WORDS = [
  'pregnant', 'expecting a baby', 'expecting', 'going to be a mother', 'garbhvati', 'garbhwati', 'pet se',
  'maa banne wali', 'maa banne vali', 'maa banane wali', 'baby hone wala', 'bachcha hone wala',
  'गर्भवती', 'गर्भ से', 'पेट से', 'मां बनने वाली', 'मां बनने', 'बच्चा होने वाला',
]
export const FIRST_CHILD_WORDS = ['first', 'first time', 'pehli', 'pehla', 'pahli', 'pahla', 'पहली', 'पहला', 'पहले']
export const SECOND_CHILD_WORDS = ['second', 'doosri', 'dusri', 'doosra', 'dusra', 'दूसरी', 'दूसरा', 'दूसरे']
export const THIRD_CHILD_WORDS = ['third', 'teesri', 'tisri', 'तीसरी', 'तीसरा']

export const WIDOW_WORDS = ['widow', 'vidhwa', 'vidhva', 'विधवा', 'husband died', 'husband passed away', 'pati nahi rahe', 'पति नहीं रहे']

export const NO_INCOME_WORDS = [
  'no income', 'koi income nahi', 'income nahi', 'koi kamai nahi', 'kamai nahi', 'unemployed', 'berozgar',
  'कोई आय नहीं', 'आय नहीं', 'कोई आमदनी नहीं', 'आमदनी नहीं', 'कोई कमाई नहीं', 'कमाई नहीं', 'कोई इनकम नहीं', 'इनकम नहीं', 'बेरोज़गार',
]
export const INCOME_CUES = [
  'earn', 'earning', 'earns', 'income', 'salary', 'wage', 'wages', 'kamata', 'kamati', 'kamaata', 'kamaati',
  'kamate', 'kamai', 'kamaai', 'pagar', 'tankhwah', 'कमाता', 'कमाती', 'कमाते', 'कमाई', 'आय', 'आमदनी',
  'तनख्वाह', 'वेतन', 'पगार', 'इनकम',
]
export const MONTH_WORDS = ['month', 'monthly', 'mahina', 'mahine', 'maheena', 'mah', 'महीना', 'महीने', 'माह', 'मासिक']
export const YEAR_WORDS = ['year', 'yearly', 'annual', 'annually', 'saal', 'sal', 'salana', 'saalana', 'साल', 'सालाना', 'वार्षिक']

export const LAND_YES = ['my land', 'own land', 'own farmland', 'meri zameen', 'apni zameen', 'zameen hai', 'khet hai', 'मेरी ज़मीन', 'अपनी ज़मीन', 'ज़मीन है', 'खेत है']
export const LAND_NO = ['landless', 'no land', 'bhoomihin', 'zameen nahi', 'jameen nahi', 'khet nahi', 'भूमिहीन', 'ज़मीन नहीं', 'खेत नहीं']

export const TAX_WORDS = ['income tax', 'incometax', 'taxpayer', 'tax payer', 'itr', 'इनकम टैक्स', 'आयकर']
export const EPF_WORDS = ['epf', 'pf', 'esic', 'esi', 'provident fund', 'पीएफ', 'ईपीएफ', 'ईएसआई', 'ईएसआईसी']
export const RATION_WORDS = ['ration card', 'rashan card', 'bpl card', 'राशन कार्ड', 'बीपीएल कार्ड']
export const MIGRANT_WORDS = ['migrant', 'pravasi', 'away from home', 'doosre state', 'दूसरे राज्य', 'प्रवासी']

/** Negations that come after the thing ("ration card nahi hai"). */
export const NEG_AFTER = ['nahi', 'nahin', 'nhi', 'na', 'नहीं', 'नही', 'ना']
/** Negations that come before the thing ("I don't have a ration card"). */
export const NEG_BEFORE = ['no', 'not', 'dont', 'doesnt', 'never', 'without', 'बिना']

/** Short answers to follow-up questions. */
export const YES_WORDS = ['yes', 'yeah', 'yep', 'haan', 'han', 'ha', 'haa', 'ji', 'jee', 'ji haan', 'हां', 'जी', 'जी हां', 'है']
export const NO_WORDS = ['no', 'nope', 'nahi', 'nahin', 'nhi', 'नहीं', 'नही', 'ना', 'जी नहीं']
export const SKIP_WORDS = ['skip', 'pata nahi', 'maloom nahi', 'dont know', 'not sure', 'पता नहीं', 'मालूम नहीं', 'छोड़ो']

/** Things a person should never say to a helper. We warn and never store them. */
export const SECRET_WORDS = ['otp', 'pin', 'cvv', 'password', 'aadhaar number', 'aadhar number', 'account number', 'ओटीपी', 'पिन', 'पासवर्ड', 'आधार नंबर', 'खाता नंबर']
